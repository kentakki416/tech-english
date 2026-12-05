import {
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateStreak,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findUnitCompletedByTile,
  mergeXpAwards,
  type PathActivityFacts,
  shouldAutoCompleteGrammarTile,
  shouldCompleteTile,
  splitGrammarSectionKey,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"

import { listLearningPathUnits, resolveLearningPathProgress } from "../lib/learning-path"
import { formatDateInTimeZone } from "../lib/time-zone"
import type {
  GrammarActivity,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningPathCompletion,
  LearningPathRepository,
  LearningRecordRepository,
  ReadOptions,
  TransactionContext,
  UserRepository,
} from "../repository"

/**
 * 単語帳の答えはクライアントが作る ID で引く（保存されない答えがあり、保存した行の ID を答えの処理が返さないため）。
 * 文法の節の完了・章末テストの採点も同じ ID で引く（再送では行を書かないので、1 回目と同じ活動の報酬を引くため）
 */
export type LearningActivity =
  | { attemptId: number; kind: "reading_submission" }
  | { clientActivityId: string; kind: "grammar_section_completion" }
  | { clientActivityId: string; kind: "grammar_test_submission" }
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

type LearningActivityRewardsRepo = {
  learningRecordRepository: LearningRecordRepository
  userRepository: UserRepository
}

type GrammarPathActivity = Extract<LearningActivity, { kind: "grammar_section_completion" | "grammar_test_submission" }>

type GrammarPathRecordRepo = {
  grammarContentRepository: GrammarContentRepository
  grammarProgressRepository: GrammarProgressRepository
  learningPathRepository: LearningPathRepository
}

/**
 * tx は活動を保存したトランザクション
 */
type GrammarPathRecordDeps = {
  now: Date
  tx: TransactionContext
  userId: number
}

type GrammarPathRewardsRepo = LearningActivityRewardsRepo & {
  grammarContentRepository: GrammarContentRepository
  learningPathRepository: LearningPathRepository
}

type ActivityOccurrence = {
  occurredAt: Date
  studyDate: string
  xp: XpAward
}

/**
 * 提出・答えの直後に読まれるので、replica から読むと記録がまだ見えず、404 や XP 0 になる
 */
const PRIMARY_READ: ReadOptions = { fromPrimary: true }

/**
 * XP はこの活動が節を完了させたときだけ（完了済みの節をもう一度完了した活動は 0）
 */
const findGrammarActivityOccurrence = async (
  userId: number,
  clientActivityId: string,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  const facts = await repo.learningRecordRepository.findGrammarActivityFacts(userId, clientActivityId, PRIMARY_READ)
  if (!facts) return null
  return {
    occurredAt: facts.createdAt,
    studyDate: facts.studyDate,
    xp: facts.completedCorrectCount === null
      ? createEmptyXpAward()
      : calculateGrammarSectionXp({ firstCorrectCount: facts.completedCorrectCount }),
  }
}

const findActivityOccurrence = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  if (activity.kind === "grammar_section_completion") {
    return findGrammarActivityOccurrence(userId, activity.clientActivityId, repo)
  }
  if (activity.kind === "grammar_test_submission") {
    const facts = await repo.learningRecordRepository.findGrammarTestSubmissionFacts(userId, activity.clientActivityId, PRIMARY_READ)
    if (!facts) return null
    return { occurredAt: facts.createdAt, studyDate: facts.studyDate, xp: calculateGrammarTestSubmissionXp(facts) }
  }
  if (activity.kind === "reading_submission") {
    const facts = await repo.learningRecordRepository.findReadingSubmissionFacts(userId, activity.attemptId, PRIMARY_READ)
    if (!facts) return null
    return { occurredAt: facts.submittedAt, studyDate: facts.studyDate, xp: calculateReadingAttemptXp(facts) }
  }
  const facts = await repo.learningRecordRepository.findVocabularyReviewFacts(userId, activity.clientReviewId, PRIMARY_READ)
  if (!facts) return null
  return { occurredAt: facts.createdAt, studyDate: facts.studyDate, xp: calculateVocabularyReviewXp() }
}

/**
 * XP は保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。
 * 連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる。
 * path.completedTiles はいつも空（埋めたマスは getGrammarPathActivityRewards が足す）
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
  if (!occurrence && (activity.kind === "grammar_section_completion" || activity.kind === "grammar_test_submission")) {
    return err(notFoundError("Grammar activity not found"))
  }

  const streak = calculateStreak(studyDates, today)
  if (!occurrence) {
    return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay: false }, xp: createEmptyXpAward() })
  }

  const isFirstOfDay = occurrence.studyDate === today
    && !(await repo.learningRecordRepository.hasActivityBefore(
      userId,
      { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
      PRIMARY_READ,
    ))
  return ok({ path: { completedTiles: [] }, streak: { current: streak.current, isFirstOfDay }, xp: occurrence.xp })
}

const convertGrammarActivityToPathFacts = (activity: GrammarActivity): PathActivityFacts | null => {
  if (activity.kind === "complete") return { kind: "grammar_section_completion", sectionKey: activity.sectionKey }
  if (activity.kind !== "test") return null
  const split = splitGrammarSectionKey(activity.sectionKey)
  return split ? { chapterKey: split.chapterKey, kind: "grammar_test_submission" } : null
}

/**
 * 現在地が活動の節・章のマスなら活動で埋め、棚で先に終えていた節・章末テストのマスなら活動なしで埋める、を続ける（活動のマスの前でも後でも）。
 * 埋めたマスはどれも completed_at が now。埋めたマスを埋めた順に返す
 */
export const recordGrammarPathActivity = async (
  activity: GrammarActivity,
  repo: GrammarPathRecordRepo,
  deps: GrammarPathRecordDeps,
): Promise<LearningPathCompletion[]> => {
  const facts = convertGrammarActivityToPathFacts(activity)
  if (!facts) return []
  const [units, completions, progressList] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx }),
    repo.grammarProgressRepository.findProgressList(deps.userId, { tx: deps.tx }),
  ])

  const completedGrammarKeys = new Set(progressList.filter((row) => row.completedAt !== null).map((row) => row.sectionKey))
  const tileCount = units.reduce((sum, unit) => sum + unit.tiles.length, 0)
  const filled: LearningPathCompletion[] = []
  /**
   * マスの数を上限にする（定義やデータが壊れていても止まるように、while (true) にしない）
   */
  for (let count = 0; count < tileCount; count += 1) {
    const tile = resolveLearningPathProgress({ completions: [...completions, ...filled], units }).currentTile
    if (!tile) break
    const isActivityTile = shouldCompleteTile({ activity: facts, tile })
    if (!isActivityTile && !shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile })) break
    const [completed] = await repo.learningPathRepository.insertCompletions(
      [{ completedAt: deps.now, grammarActivityId: isActivityTile ? activity.id : null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId }],
      deps.tx,
    )
    /**
     * 同じマスを別の活動が先に埋めた（一意の索引）。続きはそちらが埋める
     */
    if (!completed) break
    filled.push(completed)
  }
  return filled
}

const isCompletedTogether = (completion: LearningPathCompletion, completedAt: Date): boolean =>
  completion.grammarActivityId === null && completion.completedAt.getTime() === completedAt.getTime()

/**
 * この活動で埋めたマス（活動の ID を持つマスと、同じ completed_at に活動なしで埋めたマス）を、ユニットとマスの順に返す。
 * 活動のマスが無ければ活動の created_at で引く（活動と同じ now で埋めるため）。今のユニットに無いキーのマスは返さない
 */
const findGrammarPathCompletedTiles = async (
  userId: number,
  activity: GrammarPathActivity,
  repo: GrammarPathRewardsRepo,
): Promise<CompletedTileView[]> => {
  const [facts, units, completions] = await Promise.all([
    repo.learningRecordRepository.findGrammarActivityFacts(userId, activity.clientActivityId, PRIMARY_READ),
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(userId, PRIMARY_READ),
  ])
  if (!facts) return []
  const activityCompletion = completions.find((completion) => completion.grammarActivityId === facts.activityId)
  const completedAt = activityCompletion?.completedAt ?? facts.createdAt
  const completedKeys = new Set(
    completions
      .filter((completion) => completion === activityCompletion || isCompletedTogether(completion, completedAt))
      .map((completion) => completion.tileKey),
  )

  const progress = resolveLearningPathProgress({ completions, units })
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
 * getLearningActivityRewards（XP・連続日数）に、この活動で埋めたマスと、終えたユニットごとの完了の XP（内訳の最後）を足す
 */
export const getGrammarPathActivityRewards = async (
  userId: number,
  activity: GrammarPathActivity,
  repo: GrammarPathRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const rewards = await getLearningActivityRewards(userId, activity, repo, deps)
  if (!rewards.ok) return rewards
  const completedTiles = await findGrammarPathCompletedTiles(userId, activity, repo)
  const unitCompletionXps = completedTiles.filter((tile) => tile.isUnitCompleted).map(() => calculateUnitCompletionXp())
  return ok({ ...rewards.value, path: { completedTiles }, xp: mergeXpAwards([rewards.value.xp, ...unitCompletionXps]) })
}
