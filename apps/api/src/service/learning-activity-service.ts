import {
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateStreakWithRescues,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  createEmptyXpAward,
  findGrammarTileToFill,
  findRescuedDatesBefore,
  findStreakMilestone,
  findUnitsCompletedByTiles,
  type GrammarActivity,
  type LearningPathCompletion,
  listStrandedTiles,
  mergeXpAwards,
  type PathActivityFacts,
  type PathProgress,
  planStreakRescue,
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
  GrammarContentRepository,
  GrammarProgressRepository,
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
  wasStranded: boolean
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
 * 活動のトランザクションの中で作り、コミットの後に呼び出し側が送るイベント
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
 * tx は活動を保存したトランザクション。lockedUnitKeys は今のプランで鍵のかかるユニット（文法の章）のキー
 */
type GrammarPathRecordDeps = {
  lockedUnitKeys: ReadonlySet<string>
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
 * 文法の節の完了の活動を client_activity_id で記録から引き、時刻・学習日・XP を返す。そのユーザーの活動が無ければ null。
 * XP はこの活動が節を完了させたときだけ付き、完了済みの節をもう一度完了した活動は 0
 */
const findGrammarActivityOccurrence = async (
  userId: number,
  clientActivityId: string,
  repo: LearningActivityRewardsRepo,
): Promise<ActivityOccurrence | null> => {
  const activityFacts = await repo.learningRecordRepository.findGrammarActivityFacts(userId, clientActivityId, PRIMARY_READ)
  if (!activityFacts) return null
  return {
    occurredAt: activityFacts.createdAt,
    studyDate: activityFacts.studyDate,
    xp: activityFacts.completedCorrectCount === null
      ? createEmptyXpAward()
      : calculateGrammarSectionXp({ firstCorrectCount: activityFacts.completedCorrectCount }),
  }
}

/**
 * 活動の種類（文法の節の完了・章末テストの採点・長文の提出・単語帳の答え）ごとに記録を引き、活動の時刻・学習日・XP を返す。そのユーザーの記録が無ければ null
 */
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
 * 活動 1 つの報酬（XP と連続学習日数）を返す。今日の最初の活動なら、連続日数の節目・今日増えた救済か・昨日まで続く救済で埋めた日も返す。
 * 長文の提出・文法の活動が記録に無ければ 404、単語帳の答えが無ければ XP 0 で返す。ユーザーが無ければ 401。
 * XP は保存せず記録から求めるので、同じ活動について何度呼んでも同じ値を返す。連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる。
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

  const streakSummary = calculateStreakWithRescues({ rescues, studyDates, today })
  const streakWithoutNotice: LearningActivityStreakView = { current: streakSummary.current, earnedRescue: false, isFirstOfDay: false, milestone: null, rescuedDates: [] }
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
      current: streakSummary.current,
      earnedRescue: rescues.some((rescue) => rescue.earnedOn === today),
      isFirstOfDay,
      milestone: findStreakMilestone(streakSummary.current),
      rescuedDates: findRescuedDatesBefore(today, streakSummary.rescuedDates),
    }
    : streakWithoutNotice
  return ok({ path: { completedTiles: [] }, streak, xp: occurrence.xp })
}

/**
 * 連続学習日数の救済を、活動を書いたトランザクション（deps.tx）の中で使う・増やす。今日（活動の study_date）の直前の学ばなかった日に救済を使い、使った後の連続日数と救済の数が条件を満たせば 1 つ増やす。
 * 救済を使った日・増やしたかと、コミットの後に送るイベント（streak_rescue_used・streak_rescue_earned）を返す。ユーザーが消えていれば何もしない
 */
export const recordStreakRescue = async (
  repo: StreakRescueRecordRepo,
  deps: { today: string; tx: TransactionContext; userId: number },
): Promise<RecordedStreakRescue> => {
  /**
   * users の行のロックで同じユーザーの活動を直列にするので、同時に届いた活動で救済を 2 回使わない
   */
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

  const rescueUses = planStreakRescue({ rescues, studyDates, today: deps.today })
  if (rescueUses.length > 0) await repo.streakRescueRepository.markUsed(rescueUses, deps.tx)

  /**
   * 使う前の行から求めても、今使った分（rescueUses と同じ日）を見込みとして数えるので、使った後の連続日数と残りの数になる。
   * 今日より後の学習した日（タイムゾーンを西に変えた直後）は数えない。その日に達した節目で、さかのぼって増やさないため
   */
  const studyDatesUntilToday = studyDates.filter((date) => date <= deps.today)
  const streakSummary = calculateStreakWithRescues({ rescues, studyDates: studyDatesUntilToday, today: deps.today })
  const earned = shouldEarnStreakRescue({ availableCount: streakSummary.availableRescueCount, current: streakSummary.current })
    && await repo.streakRescueRepository.insertEarned(deps.userId, deps.today, deps.tx)
  const usedDates = rescueUses.map((use) => use.usedOn)
  const events = usedDates.map((usedOn): TrackEventInput => ({
    name: "streak_rescue_used",
    properties: { rescued_date: usedOn },
    source: "api",
    userId: deps.userId,
  }))
  if (earned) events.push({ name: "streak_rescue_earned", properties: { streak: streakSummary.current }, source: "api", userId: deps.userId })
  return { earned, events, usedDates }
}

/**
 * 文法の活動を、学習パスのマスを埋めるかの判定に渡す形にする。節の完了は節のキー、章末テストの採点は章のキーを持たせ、設問への答えと、章のキーを読めない章末テストは null
 */
const convertGrammarActivityToPathFacts = (activity: GrammarActivity): PathActivityFacts | null => {
  if (activity.kind === "complete") return { kind: "grammar_section_completion", sectionKey: activity.sectionKey }
  if (activity.kind !== "test") return null
  const sectionKeyParts = splitGrammarSectionKey(activity.sectionKey)
  return sectionKeyParts ? { chapterKey: sectionKeyParts.chapterKey, kind: "grammar_test_submission" } : null
}

/**
 * 埋めたマスごとに path_tile_completed を作り、そのマスでユニットを終えたなら path_unit_completed を続ける。活動なしで埋めたマスの activity は auto
 */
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
  const completedUnitByTileKey = findUnitsCompletedByTiles({ progress, tileKeys: new Set(filled.map((completion) => completion.tileKey)) })
  return filled.flatMap((completion): TrackEventInput[] => {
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
    if (!completedUnitByTileKey.has(completion.tileKey)) return [tileEvent]
    return [tileEvent, { name: "path_unit_completed", properties: { unit_key: unitKey }, source: "api", userId }]
  })
}

/**
 * 文法の活動で学習パスのマスを埋め、埋めたマスを埋めた順に、コミットの後に送るイベントと合わせて返す。
 * 取り残しのマスと現在地のマスのうち、活動の節・章のマスは活動で、棚で先に終えていた節・章末テストのマスは活動なしで、埋めるマスが無くなるまで続けて埋める（活動のマスの前でも後でも）。
 * 現在地は鍵のユニット（deps.lockedUnitKeys）を飛ばして決める
 */
export const recordGrammarPathActivity = async (
  activity: GrammarActivity,
  repo: GrammarPathRecordRepo,
  deps: GrammarPathRecordDeps,
): Promise<RecordedGrammarPathActivity> => {
  const pathActivityFacts = convertGrammarActivityToPathFacts(activity)
  if (!pathActivityFacts) return { completedTiles: [], events: [] }
  const [units, completions, progressList] = await Promise.all([
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(deps.userId, { tx: deps.tx }),
    repo.grammarProgressRepository.findProgressList(deps.userId, { tx: deps.tx }),
  ])

  const completedGrammarKeys = new Set(progressList.filter((row) => row.completedAt !== null).map((row) => row.sectionKey))
  const tileCount = units.reduce((sum, unit) => sum + unit.tiles.length, 0)
  const filledCompletions: LearningPathCompletion[] = []
  /**
   * マスの数を上限にする（定義やデータが壊れていても止まるように、while (true) にしない）
   */
  for (let count = 0; count < tileCount; count += 1) {
    const progress = resolveLearningPathProgress({ completions: [...completions, ...filledCompletions], lockedUnitKeys: deps.lockedUnitKeys, units })
    const tileToFill = findGrammarTileToFill({ activity: pathActivityFacts, completedGrammarKeys, progress })
    if (!tileToFill) break
    /**
     * 活動なしで埋めるマスも、completed_at を活動の created_at にする（報酬で、活動のマスまで届かなかったときも活動の時刻で引けるように）
     */
    const [insertedCompletion] = await repo.learningPathRepository.insertCompletions(
      [{
        completedAt: activity.createdAt,
        grammarActivityId: tileToFill.isActivityTile ? activity.id : null,
        tileKey: tileToFill.tile.key,
        tileKind: tileToFill.tile.kind,
        userId: deps.userId,
      }],
      deps.tx,
    )
    /**
     * 同じマスを別の活動が先に埋めた（一意の索引）。続きはそちらが埋める
     */
    if (!insertedCompletion) break
    filledCompletions.push(insertedCompletion)
  }
  return {
    completedTiles: filledCompletions,
    events: buildPathCompletionEvents({
      activityKind: pathActivityFacts.kind,
      filled: filledCompletions,
      progress: resolveLearningPathProgress({ completions: [...completions, ...filledCompletions], units }),
      userId: deps.userId,
    }),
  }
}

/**
 * 学習パスの埋まったマスが、活動なしで completedAt ちょうどに埋めたものなら true を返す
 */
const isAutoCompletedAt = (completion: LearningPathCompletion, completedAt: Date): boolean =>
  completion.grammarActivityId === null && completion.completedAt.getTime() === completedAt.getTime()

/**
 * この文法の活動で埋めたマス（活動の ID を持つマスと、活動の created_at に活動なしで埋めたマス）を、そのマスでユニットを終えたか・活動の前は取り残しだったかと合わせて、
 * ユニットとマスの順に返す。今のユニットに無いキーのマスは返さない。活動が記録に無ければ空
 */
const findGrammarPathCompletedTiles = async (
  userId: number,
  activity: GrammarPathActivity,
  repo: GrammarPathRewardsRepo,
): Promise<CompletedTileView[]> => {
  const [activityFacts, units, completions] = await Promise.all([
    repo.learningRecordRepository.findGrammarActivityFacts(userId, activity.clientActivityId, PRIMARY_READ),
    listLearningPathUnits(repo.grammarContentRepository),
    repo.learningPathRepository.findCompletions(userId, PRIMARY_READ),
  ])
  if (!activityFacts) return []
  const activityTileKeys = new Set(
    completions
      .filter((completion) => completion.grammarActivityId === activityFacts.activityId || isAutoCompletedAt(completion, activityFacts.createdAt))
      .map((completion) => completion.tileKey),
  )

  const progress = resolveLearningPathProgress({ completions, units })
  const completedUnitByTileKey = findUnitsCompletedByTiles({ progress, tileKeys: activityTileKeys })
  /**
   * 後の活動で埋まったマスを入れると、この活動で現在地から埋めたマスも取り残しに見えるので、活動より前に埋まったマスだけで求める
   */
  const progressBeforeActivity = resolveLearningPathProgress({
    completions: completions.filter((completion) => completion.completedAt.getTime() < activityFacts.createdAt.getTime()),
    units,
  })
  const strandedTileKeys = new Set(listStrandedTiles(progressBeforeActivity).map((tile) => tile.key))
  return progress.units.flatMap((unitProgress) =>
    unitProgress.tiles
      .filter((tileProgress) => activityTileKeys.has(tileProgress.tile.key))
      .map((tileProgress): CompletedTileView => ({
        isUnitCompleted: completedUnitByTileKey.has(tileProgress.tile.key),
        key: tileProgress.tile.key,
        title: tileProgress.tile.title,
        unitTitle: unitProgress.unit.title,
        wasStranded: strandedTileKeys.has(tileProgress.tile.key),
      })))
}

/**
 * 文法の節の完了・章末テストの採点の報酬を返す。getLearningActivityRewards（XP・連続日数）に、この活動で埋めたマスと、終えたユニットごとの完了の XP（内訳の最後）を足す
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
