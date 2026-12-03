import {
  calculateReadingAttemptXp,
  calculateStreak,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findPathTile,
  findUnitCompletedByTile,
  LEARNING_PATH_UNITS,
  mergeXpAwards,
  type PathProgress,
  type PathTileDefinition,
  shouldAutoCompleteTile,
  shouldCompleteTile,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"

import { resolveLearningPathProgress } from "../lib/learning-path"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  InsertLearningPathCompletionInput,
  LearningPathCompletion,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  TransactionContext,
  UserRepository,
  VocabularyRepository,
} from "../repository"

/**
 * 単語帳の答えは client_review_id で引く（保存されない答えがあり、保存した行の ID を答えの処理が返さないため）
 */
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientReviewId: string; kind: "vocabulary_review" }

export type CompletedTileView = {
  isUnitCompleted: boolean
  key: string
  title: string
  unitTitle: string
}

export type LearningActivityRewardsView = {
  path: { completedTile: CompletedTileView | null }
  streak: { current: number; isFirstOfDay: boolean }
  xp: XpAward
}

/**
 * completedTiles はこの活動で埋めたマスを埋めた順に並べる（活動のマスと、続けて自動で埋めた単語のマス）
 */
export type RecordedLearningActivity = {
  completedTiles: LearningPathCompletion[]
}

type LearningActivityRecordRepo = {
  learningPathRepository: LearningPathRepository
  vocabularyRepository: VocabularyRepository
}

/**
 * today は活動の日（users.timezone での日付）
 */
type LearningActivityRecordDeps = {
  now: Date
  today: string
  tx: TransactionContext
  userId: number
}

type LearningActivityRewardsRepo = {
  learningPathRepository: LearningPathRepository
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type ActivityReference = { readingAttemptId: number } | { vocabularyReviewId: number }

type ActivityOccurrence = {
  occurredAt: Date
  reference: ActivityReference
  studyDate: string
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

const countVocabularyRemaining = async (repo: LearningActivityRecordRepo, deps: LearningActivityRecordDeps): Promise<number> => {
  const counts = await repo.vocabularyRepository.summarize(deps.userId, deps.today, deps.tx)
  return counts.dueCount + counts.newCount
}

/**
 * 活動が現在地のマスの条件に合えば、埋める行を返す
 */
const buildActivityCompletion = async (
  activity: LearningActivity,
  current: { startedAt: Date | null; tile: PathTileDefinition },
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<InsertLearningPathCompletionInput | null> => {
  const { tile } = current
  const base = { completedAt: deps.now, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId }
  if (activity.kind === "reading_submission") {
    if (!shouldCompleteTile({ activity: { kind: "reading_submission" }, tile })) return null
    return { ...base, readingAttemptId: activity.attemptId, vocabularyReviewId: null }
  }

  /**
   * 単語帳の今日の分の集計が重いので、現在地が単語のマスのときだけ数える
   */
  if (tile.kind !== "vocabulary") return null
  const reviewId = await repo.learningPathRepository.findVocabularyReviewId(deps.userId, activity.clientReviewId, deps.tx)
  if (reviewId === null) return null
  const answeredCount = await repo.learningPathRepository.countVocabularyReviewsSince(
    deps.userId,
    { since: current.startedAt, studyDate: deps.today },
    deps.tx,
  )
  const remainingCount = await countVocabularyRemaining(repo, deps)
  if (!shouldCompleteTile({ activity: { answeredCount, kind: "vocabulary_review", remainingCount }, tile })) return null
  return { ...base, readingAttemptId: null, vocabularyReviewId: reviewId }
}

const completeEmptyVocabularyTile = async (
  progress: PathProgress,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<LearningPathCompletion | null> => {
  const tile = progress.currentTile
  if (tile?.kind !== "vocabulary") return null
  if (!shouldAutoCompleteTile({ tile, vocabularyRemainingCount: await countVocabularyRemaining(repo, deps) })) return null
  const [completed] = await repo.learningPathRepository.insertCompletions(
    [{ completedAt: deps.now, readingAttemptId: null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId, vocabularyReviewId: null }],
    deps.tx,
  )
  return completed ?? null
}

/**
 * 現在地のマスの条件に合えば埋める。deps.tx は提出・答えの保存と同じトランザクションにする（マスを埋めるのは活動のときだけなので、
 * 提出だけが残ってマスの記録が落ちると、そのマスは二度と埋まらない）。失敗は throw してトランザクションごと巻き戻す
 */
export const recordLearningActivity = async (
  activity: LearningActivity,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<RecordedLearningActivity> => {
  const completions = await repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx })
  const progress = resolveLearningPathProgress(completions)
  if (!progress.currentTile) return { completedTiles: [] }

  const input = await buildActivityCompletion(activity, { startedAt: progress.currentTileStartedAt, tile: progress.currentTile }, repo, deps)
  if (!input) return { completedTiles: [] }
  const [completed] = await repo.learningPathRepository.insertCompletions([input], deps.tx)
  /**
   * 同じマスを別の活動が同時に埋めた（一意の索引）。そちらが続きも埋める
   */
  if (!completed) return { completedTiles: [] }

  const autoCompleted = await completeEmptyVocabularyTile(resolveLearningPathProgress([...completions, completed]), repo, deps)
  return { completedTiles: autoCompleted ? [completed, autoCompleted] : [completed] }
}

const findActivityOccurrence = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  if (activity.kind === "reading_submission") {
    const facts = await repo.learningRecordRepository.findReadingSubmissionFacts(userId, activity.attemptId, PRIMARY_READ)
    if (!facts) return null
    return {
      occurredAt: facts.submittedAt,
      reference: { readingAttemptId: activity.attemptId },
      studyDate: facts.studyDate,
      xp: calculateReadingAttemptXp(facts),
    }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return {
    occurredAt: facts.createdAt,
    reference: { vocabularyReviewId: facts.reviewId },
    studyDate: facts.studyDate,
    xp: calculateVocabularyReviewXp(),
  }
}

const isCompletedByActivity = (completion: LearningPathCompletion, reference: ActivityReference): boolean =>
  "readingAttemptId" in reference
    ? completion.readingAttemptId === reference.readingAttemptId
    : completion.vocabularyReviewId === reference.vocabularyReviewId

/**
 * 定義から消えたキーのマスは null
 */
const findCompletedTile = async (
  userId: number,
  reference: ActivityReference,
  repo: LearningActivityRewardsRepo,
): Promise<CompletedTileView | null> => {
  const completions = await repo.learningPathRepository.findCompletions(userId, PRIMARY_READ)
  const completion = completions.find((candidate) => isCompletedByActivity(candidate, reference))
  if (!completion) return null
  const located = findPathTile({ tileKey: completion.tileKey, units: LEARNING_PATH_UNITS })
  if (!located) return null
  const completedUnit = findUnitCompletedByTile({ progress: resolveLearningPathProgress(completions), tileKey: completion.tileKey })
  return { isUnitCompleted: completedUnit !== null, key: located.tile.key, title: located.tile.title, unitTitle: located.unit.title }
}

/**
 * XP とマスは保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。
 * 連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる
 */
export const getLearningActivityRewards = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const [occurrence, studyDates] = await Promise.all([
    findActivityOccurrence(userId, activity, repo),
    repo.learningRecordRepository.findStudyDates(userId, PRIMARY_READ),
  ])
  if (!occurrence && activity.kind === "reading_submission") return err(notFoundError("Submitted attempt not found"))

  const streak = calculateStreak(studyDates, today)
  if (!occurrence) {
    return ok({ path: { completedTile: null }, streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isTodayActivity = occurrence.studyDate === today
  const [hasEarlierActivity, completedTile] = await Promise.all([
    isTodayActivity
      ? repo.learningRecordRepository.hasActivityBefore(
        userId,
        { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
        PRIMARY_READ,
      )
      : Promise.resolve(false),
    findCompletedTile(userId, occurrence.reference, repo),
  ])
  return ok({
    path: { completedTile },
    streak: { current: streak.current, isFirstOfDay: isTodayActivity && !hasEarlierActivity },
    xp: completedTile?.isUnitCompleted ? mergeXpAwards([occurrence.xp, calculateUnitCompletionXp()]) : occurrence.xp,
  })
}
