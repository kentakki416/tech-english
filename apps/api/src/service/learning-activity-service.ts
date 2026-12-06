import {
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateStreakWithRescues,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findRescuedDatesBefore,
  findStreakMilestone,
  findUnitCompletedByTile,
  mergeXpAwards,
  type PathActivityFacts,
  type PathProgress,
  planStreakRescue,
  shouldAutoCompleteGrammarTile,
  shouldCompleteTile,
  shouldEarnStreakRescue,
  splitGrammarSectionKey,
  type XpAward,
} from "@repo/domain"
import { err, notFoundError, ok, Result, unauthorizedError } from "@repo/errors"
import type { TrackEventInput } from "@repo/events"

import { findUserForStudyDate } from "../lib/find-user-for-study-date"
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
  StreakRescueRepository,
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

export type LearningActivityStreakView = {
  current: number
  earnedRescue: boolean
  isFirstOfDay: boolean
  milestone: number | null
  rescuedDates: string[]
}

export type LearningActivityRewardsView = {
  path: { completedTiles: CompletedTileView[] }
  streak: LearningActivityStreakView
  xp: XpAward
}

type LearningActivityRewardsRepo = {
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  userRepository: UserRepository
}

type StreakRescueRecordRepo = {
  learningRecordRepository: LearningRecordRepository
  streakRescueRepository: StreakRescueRepository
  userRepository: UserRepository
}

/**
 * 活動のトランザクションの中で作り、コミットの後に呼び出し側が送るイベント。トランザクションの中で送ると、巻き戻した活動のイベントが残るため
 */
export type PendingActivityEvents = TrackEventInput[]

export type RecordedStreakRescue = {
  earned: boolean
  events: PendingActivityEvents
  usedDates: string[]
}

export type RecordedGrammarPathActivity = {
  completedTiles: LearningPathCompletion[]
  events: PendingActivityEvents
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
 * 学習パスを読まないので、path.completedTiles はいつも空
 */
export const getLearningActivityRewards = async (
  userId: number,
  activity: LearningActivity,
  repo: LearningActivityRewardsRepo,
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const user = await findUserForStudyDate(userId, repo)
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const [occurrence, studyDates, rescues] = await Promise.all([
    findActivityOccurrence(userId, activity, repo),
    repo.learningRecordRepository.findStudyDates(userId, PRIMARY_READ),
    repo.streakRescueRepository.findByUserId(userId, PRIMARY_READ),
  ])
  if (!occurrence && activity.kind === "reading_submission") return err(notFoundError("Submitted attempt not found"))
  if (!occurrence && (activity.kind === "grammar_section_completion" || activity.kind === "grammar_test_submission")) {
    return err(notFoundError("Grammar activity not found"))
  }

  const summary = calculateStreakWithRescues({ rescues, studyDates, today })
  const streakWithoutNotice: LearningActivityStreakView = { current: summary.current, earnedRescue: false, isFirstOfDay: false, milestone: null, rescuedDates: [] }
  if (!occurrence) {
    return ok({ path: { completedTiles: [] }, streak: streakWithoutNotice, xp: createEmptyXpAward() })
  }

  const isFirstOfDay = occurrence.studyDate === today
    && !(await repo.learningRecordRepository.hasActivityBefore(
      userId,
      { before: occurrence.occurredAt, studyDate: occurrence.studyDate },
      PRIMARY_READ,
    ))
  const streak: LearningActivityStreakView = isFirstOfDay
    ? {
      current: summary.current,
      earnedRescue: rescues.some((rescue) => rescue.earnedOn === today),
      isFirstOfDay,
      milestone: findStreakMilestone(summary.current),
      rescuedDates: findRescuedDatesBefore(today, summary.rescuedDates),
    }
    : streakWithoutNotice
  return ok({ path: { completedTiles: [] }, streak, xp: occurrence.xp })
}

/**
 * 活動を書いたトランザクション（tx）で呼ぶ。今日（活動の study_date）の直前の学ばなかった日に救済を使い、使った後の連続日数と数で増やす条件を満たせば 1 つ増やす。
 * users の行のロックで同じユーザーの活動を直列にするので、同時に届いた活動で救済を 2 回使わない
 */
export const recordStreakRescue = async (
  repo: StreakRescueRecordRepo,
  deps: { today: string; tx: TransactionContext; userId: number },
): Promise<RecordedStreakRescue> => {
  const isLocked = await repo.userRepository.lockUser(deps.userId, deps.tx)
  if (!isLocked) return { earned: false, events: [], usedDates: [] }
  /**
   * その日の 2 回目の活動からは何も変わらない（直前の空きは 1 回目で使い終え、増やすのは 1 日 1 つ）ので、学習した日を全部読まずに返す
   */
  if (await repo.learningRecordRepository.hasMultipleActivitiesOn(deps.userId, deps.today, deps.tx)) {
    return { earned: false, events: [], usedDates: [] }
  }
  const [studyDates, rescues] = await Promise.all([
    repo.learningRecordRepository.findStudyDates(deps.userId, { tx: deps.tx }),
    repo.streakRescueRepository.findByUserId(deps.userId, { tx: deps.tx }),
  ])

  const uses = planStreakRescue({ rescues, studyDates, today: deps.today })
  if (uses.length > 0) await repo.streakRescueRepository.markUsed(uses, deps.tx)

  /**
   * 使う前の行から求めても、今使った分（uses と同じ日）を見込みとして数えるので、使った後の連続日数と残りの数になる。
   * 今日より後の学習した日（タイムゾーンを西に変えた直後）は数えない。その日に達した節目で、さかのぼって増やさないため
   */
  const studyDatesUntilToday = studyDates.filter((date) => date <= deps.today)
  const streak = calculateStreakWithRescues({ rescues, studyDates: studyDatesUntilToday, today: deps.today })
  const earned = shouldEarnStreakRescue({ availableCount: streak.availableRescueCount, current: streak.current })
    && await repo.streakRescueRepository.insertEarned(deps.userId, deps.today, deps.tx)
  const usedDates = uses.map((use) => use.usedOn)
  const events = usedDates.map((usedOn): TrackEventInput => ({
    name: "streak_rescue_used",
    properties: { rescued_date: usedOn },
    source: "api",
    userId: deps.userId,
  }))
  if (earned) events.push({ name: "streak_rescue_earned", properties: { streak: streak.current }, source: "api", userId: deps.userId })
  return { earned, events, usedDates }
}

const convertGrammarActivityToPathFacts = (activity: GrammarActivity): PathActivityFacts | null => {
  if (activity.kind === "complete") return { kind: "grammar_section_completion", sectionKey: activity.sectionKey }
  if (activity.kind !== "test") return null
  const split = splitGrammarSectionKey(activity.sectionKey)
  return split ? { chapterKey: split.chapterKey, kind: "grammar_test_submission" } : null
}

const buildPathCompletionEvents = ({
  activityKind,
  filled,
  progress,
  userId,
}: {
  activityKind: PathActivityFacts["kind"]
  filled: readonly LearningPathCompletion[]
  progress: PathProgress
  userId: number
}): TrackEventInput[] => {
  const unitKeyByTileKey = new Map(progress.units.flatMap((unit) => unit.tiles.map((tile) => [tile.tile.key, unit.unit.key] as const)))
  return filled.flatMap((completion, index): TrackEventInput[] => {
    const unitKey = unitKeyByTileKey.get(completion.tileKey) ?? ""
    const tileEvent: TrackEventInput = {
      name: "path_tile_completed",
      properties: {
        activity: completion.grammarActivityId === null ? "auto" : activityKind,
        tile_key: completion.tileKey,
        tile_kind: completion.tileKind,
        unit_key: unitKey,
      },
      source: "api",
      userId,
    }
    /**
     * 1 つの活動で同じユニットのマスを続けて埋めると、どれも同じ時刻なので findUnitCompletedByTile はどれにもユニットを返す。
     * ユニットの完了は、そのユニットで最後に埋めたマスの後に 1 つだけにする
     */
    const isLastFilledInUnit = filled.slice(index + 1).every((later) => unitKeyByTileKey.get(later.tileKey) !== unitKey)
    if (!isLastFilledInUnit || findUnitCompletedByTile({ progress, tileKey: completion.tileKey }) === null) return [tileEvent]
    return [tileEvent, { name: "path_unit_completed", properties: { unit_key: unitKey }, source: "api", userId }]
  })
}

/**
 * 現在地が活動の節・章のマスなら活動で埋め、棚で先に終えていた節・章末テストのマスなら活動なしで埋める、を続ける（活動のマスの前でも後でも）。
 * 埋めたマスの completed_at はどれも活動の created_at にする（報酬で、活動のマスまで届かなかったときも活動の時刻で引けるように）。
 * 埋めたマスを埋めた順に返す
 */
export const recordGrammarPathActivity = async (
  activity: GrammarActivity,
  repo: GrammarPathRecordRepo,
  deps: GrammarPathRecordDeps,
): Promise<RecordedGrammarPathActivity> => {
  const facts = convertGrammarActivityToPathFacts(activity)
  if (!facts) return { completedTiles: [], events: [] }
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
      [{ completedAt: activity.createdAt, grammarActivityId: isActivityTile ? activity.id : null, tileKey: tile.key, tileKind: tile.kind, userId: deps.userId }],
      deps.tx,
    )
    /**
     * 同じマスを別の活動が先に埋めた（一意の索引）。続きはそちらが埋める
     */
    if (!completed) break
    filled.push(completed)
  }
  return {
    completedTiles: filled,
    events: buildPathCompletionEvents({
      activityKind: facts.kind,
      filled,
      progress: resolveLearningPathProgress({ completions: [...completions, ...filled], units }),
      userId: deps.userId,
    }),
  }
}

const isAutoCompletedAt = (completion: LearningPathCompletion, completedAt: Date): boolean =>
  completion.grammarActivityId === null && completion.completedAt.getTime() === completedAt.getTime()

/**
 * この活動で埋めたマス（活動の ID を持つマスと、活動の created_at に活動なしで埋めたマス）を、ユニットとマスの順に返す。
 * 今のユニットに無いキーのマスは返さない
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
  const completedKeys = new Set(
    completions
      .filter((completion) => completion.grammarActivityId === facts.activityId || isAutoCompletedAt(completion, facts.createdAt))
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
