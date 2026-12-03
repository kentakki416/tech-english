import {
  calculateReadingAttemptXp,
  calculateStreak,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findUnitCompletedByTile,
  mergeXpAwards,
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
  path: { completedTiles: CompletedTileView[] }
  streak: { current: number; isFirstOfDay: boolean }
  xp: XpAward
}

/**
 * completedTiles はこの活動で埋めたマスを埋めた順に並べる（活動のマスと、その前後に活動なしで埋めた単語のマス）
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

/**
 * tileCompletedAt はこの活動で埋めたマスの completed_at。単語帳の答えはその時刻が記録に残らないので null
 */
type ActivityOccurrence = {
  occurredAt: Date
  reference: ActivityReference
  studyDate: string
  tileCompletedAt: Date | null
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * 今日の復習と新しい単語の残りを、最初に呼ばれたときに 1 回だけ数える（1 回の活動の中ではマスを埋めても単語帳の行は変わらず、集計が重いため）
 */
const createVocabularyRemainingCounter = (repo: LearningActivityRecordRepo, deps: LearningActivityRecordDeps): () => Promise<number> => {
  let remaining: Promise<number> | null = null
  return async () => {
    remaining ??= repo.vocabularyRepository
      .summarize(deps.userId, deps.today, deps.tx)
      .then((counts) => counts.dueCount + counts.newCount)
    return remaining
  }
}

/**
 * 活動が現在地のマスの条件に合えば、埋める行を返す
 */
const buildActivityCompletion = async (
  activity: LearningActivity,
  current: { startedAt: Date | null; tile: PathTileDefinition },
  countVocabularyRemaining: () => Promise<number>,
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
  const remainingCount = await countVocabularyRemaining()
  if (!shouldCompleteTile({ activity: { answeredCount, kind: "vocabulary_review", remainingCount }, tile })) return null
  return { ...base, readingAttemptId: null, vocabularyReviewId: reviewId }
}

const buildEmptyVocabularyTileCompletion = async (
  tile: PathTileDefinition,
  countVocabularyRemaining: () => Promise<number>,
  deps: LearningActivityRecordDeps,
): Promise<InsertLearningPathCompletionInput | null> => {
  if (tile.kind !== "vocabulary") return null
  if (!shouldAutoCompleteTile({ tile, vocabularyRemainingCount: await countVocabularyRemaining() })) return null
  return { completedAt: deps.now, readingAttemptId: null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId, vocabularyReviewId: null }
}

/**
 * 現在地から順に、活動が条件に合うマスを 1 つと、今日の分が 0 枚の単語のマスを活動なしで埋める（0 枚の単語のマスは、活動のマスの前でも後でも埋める）。
 * 埋めたマスはすべて同じ completed_at（deps.now）にする。
 * deps.tx は提出・答えの保存と同じトランザクションにする（マスを埋めるのは活動のときだけなので、提出だけが残ってマスの記録が落ちると、
 * そのマスは二度と埋まらない）。失敗は throw してトランザクションごと巻き戻す
 */
export const recordLearningActivity = async (
  activity: LearningActivity,
  repo: LearningActivityRecordRepo,
  deps: LearningActivityRecordDeps,
): Promise<RecordedLearningActivity> => {
  const completions = await repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx })
  const countVocabularyRemaining = createVocabularyRemainingCounter(repo, deps)
  const completedTiles: LearningPathCompletion[] = []
  let isActivityCompletionRecorded = false

  while (true) {
    const progress = resolveLearningPathProgress([...completions, ...completedTiles])
    if (!progress.currentTile) break
    const activityInput = isActivityCompletionRecorded
      ? null
      : await buildActivityCompletion(
        activity,
        { startedAt: progress.currentTileStartedAt, tile: progress.currentTile },
        countVocabularyRemaining,
        repo,
        deps,
      )
    const input = activityInput ?? await buildEmptyVocabularyTileCompletion(progress.currentTile, countVocabularyRemaining, deps)
    if (!input) break
    const [completed] = await repo.learningPathRepository.insertCompletions([input], deps.tx)
    /**
     * 同じマスを別の活動が同時に埋めた（一意の索引）。そちらが続きも埋める
     */
    if (!completed) break
    completedTiles.push(completed)
    if (activityInput) isActivityCompletionRecorded = true
  }
  return { completedTiles }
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
      /**
       * 提出は submitted_at と同じ now でマスを埋める
       */
      tileCompletedAt: facts.submittedAt,
      xp: calculateReadingAttemptXp(facts),
    }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return {
    occurredAt: facts.createdAt,
    reference: { vocabularyReviewId: facts.reviewId },
    studyDate: facts.studyDate,
    tileCompletedAt: null,
    xp: calculateVocabularyReviewXp(),
  }
}

const isCompletedByActivity = (completion: LearningPathCompletion, reference: ActivityReference): boolean =>
  "readingAttemptId" in reference
    ? completion.readingAttemptId === reference.readingAttemptId
    : completion.vocabularyReviewId === reference.vocabularyReviewId

const isAutoCompletedVocabularyTile = (completion: LearningPathCompletion): boolean =>
  completion.tileKind === "vocabulary" && completion.readingAttemptId === null && completion.vocabularyReviewId === null

/**
 * この活動で埋めたマス（活動の ID を持つマスと、同じ completed_at に活動なしで埋めた単語のマス）を、定義の順に返す。定義から消えたキーのマスは返さない
 */
const findCompletedTiles = async (
  userId: number,
  occurrence: ActivityOccurrence,
  repo: LearningActivityRewardsRepo,
): Promise<CompletedTileView[]> => {
  const completions = await repo.learningPathRepository.findCompletions(userId, PRIMARY_READ)
  const activityCompletion = completions.find((completion) => isCompletedByActivity(completion, occurrence.reference))
  const completedAt = activityCompletion?.completedAt ?? occurrence.tileCompletedAt
  if (!completedAt) return []
  const completedKeys = new Set(
    completions
      .filter((completion) => completion === activityCompletion
        || (isAutoCompletedVocabularyTile(completion) && completion.completedAt.getTime() === completedAt.getTime()))
      .map((completion) => completion.tileKey),
  )

  const progress = resolveLearningPathProgress(completions)
  return progress.units.flatMap((unitProgress) => {
    const tiles = unitProgress.tiles.filter((tileProgress) => completedKeys.has(tileProgress.tile.key))
    return tiles.map((tileProgress, index): CompletedTileView => ({
      isUnitCompleted: index === tiles.length - 1 && findUnitCompletedByTile({ progress, tileKey: tileProgress.tile.key }) !== null,
      key: tileProgress.tile.key,
      title: tileProgress.tile.title,
      unitTitle: unitProgress.unit.title,
    }))
  })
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
    return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isTodayActivity = occurrence.studyDate === today
  const [hasEarlierActivity, completedTiles] = await Promise.all([
    isTodayActivity
      ? repo.learningRecordRepository.hasActivityBefore(
        userId,
        { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
        PRIMARY_READ,
      )
      : Promise.resolve(false),
    findCompletedTiles(userId, occurrence, repo),
  ])
  const unitCompletionXps = completedTiles.filter((tile) => tile.isUnitCompleted).map(() => calculateUnitCompletionXp())
  return ok({
    path: { completedTiles },
    streak: { current: streak.current, isFirstOfDay: isTodayActivity && !hasEarlierActivity },
    xp: mergeXpAwards([occurrence.xp, ...unitCompletionXps]),
  })
}
