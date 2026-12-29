import {
  buildWeeklyMissionTargets,
  calculateGrammarSectionXp,
  calculateGrammarTestSubmissionXp,
  calculateReadingAttemptXp,
  calculateStreakWithRescues,
  calculateUnitCompletionXp,
  calculateVocabularyReviewXp,
  calculateXpTotal,
  canEarnStreakRescue,
  countRemainingGrammarItems,
  createEmptyXpAward,
  findGrammarTileToFill,
  findLevelUp,
  findRescuedDatesBefore,
  findStreakMilestone,
  findUnitsCompletedByTiles,
  getWeekRange,
  type GrammarActivity,
  isWeeklyMissionCompleted,
  type LearningPathCompletion,
  listCompletedUnits,
  listStrandedTiles,
  mergeXpAwards,
  type PathActivityFacts,
  type PathProgress,
  planStreakRescue,
  shouldEarnStreakRescue,
  splitGrammarSectionKey,
  type StudySchedule,
  type WeeklyMission,
  type WeeklyMissionCounts,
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
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../repository"

import { findLockedGrammarChapterKeys } from "./plan-service"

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
  /**
   * この活動で上がった先のレベル（2 つ以上上がったら一番上）。上がらなければ null
   */
  levelUp: number | null
  path: { completedTiles: CompletedTileView[] }
  streak: LearningActivityStreakView
  /**
   * この活動で週のミッションを達成したときだけ値（rescueEarned は達成で救済が増えたか）、ほかは null
   */
  weeklyMission: Pick<WeeklyMission, "rescueEarned"> | null
  xp: XpAward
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

export type RecordedWeeklyMission = {
  events: PendingActivityEvents
}

type GrammarPathActivity = Extract<LearningActivity, { kind: "grammar_section_completion" | "grammar_test_submission" }>

type ActivityOccurrence = {
  occurredAt: Date
  studyDate: string
  xp: XpAward
}

/**
 * occurredAt は活動の時刻（記録に無い単語帳の答えなら null）
 */
type ResolvedActivityRewards = {
  occurredAt: Date | null
  rewards: Omit<LearningActivityRewardsView, "levelUp">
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
  input: { clientActivityId: string; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository },
): Promise<ActivityOccurrence | null> => {
  const activityFacts = await repo.learningRecordRepository.findGrammarActivityFacts(input.userId, input.clientActivityId, PRIMARY_READ)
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
  input: { activity: LearningActivity; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository },
): Promise<ActivityOccurrence | null> => {
  const { activity, userId } = input
  if (activity.kind === "grammar_section_completion") {
    return findGrammarActivityOccurrence({ clientActivityId: activity.clientActivityId, userId }, repo)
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
 * 活動を、種類と ID をつないだ 1 つの文字列のキー（`{種類}:{ID}`）にする
 */
export const buildLearningActivityKey = (activity: LearningActivity): string => {
  if (activity.kind === "reading_submission") return `${activity.kind}:${activity.attemptId}`
  if (activity.kind === "vocabulary_review") return `${activity.kind}:${activity.clientReviewId}`
  return `${activity.kind}:${activity.clientActivityId}`
}

/**
 * 活動（activity）が、その学習日（studyDate）の週の週のミッションを達成させたなら、達成で救済が増えたかを返す。行の無い週・未達成の週・ほかの活動で達成した週は null
 */
const findWeeklyMissionCompletedBy = async (
  input: { activity: LearningActivity; studyDate: string; userId: number },
  repo: { weeklyMissionRepository: WeeklyMissionRepository },
): Promise<Pick<WeeklyMission, "rescueEarned"> | null> => {
  const mission = await repo.weeklyMissionRepository.findByWeek(input.userId, getWeekRange(input.studyDate).start, PRIMARY_READ)
  return mission?.completedActivityKey === buildLearningActivityKey(input.activity) ? { rescueEarned: mission.rescueEarned } : null
}

/**
 * 活動 1 つの、レベルを除いた報酬（XP・連続学習日数・週のミッション）と活動の時刻を返す。
 * 長文の提出・文法の活動が記録に無ければ 404、単語帳の答えが無ければ XP 0 で返す。ユーザーが無ければ 401
 */
const resolveActivityRewards = async (
  input: { activity: LearningActivity; userId: number },
  repo: {
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    userRepository: UserRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { now: Date },
): Promise<Result<ResolvedActivityRewards>> => {
  const { activity, userId } = input
  const user = await findUserForStudyDate(userId, { userRepository: repo.userRepository })
  if (!user) return err(unauthorizedError("User not found"))
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const [occurrence, studyDates, rescues] = await Promise.all([
    findActivityOccurrence(input, { learningRecordRepository: repo.learningRecordRepository }),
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
    return ok({
      occurredAt: null,
      rewards: { path: { completedTiles: [] }, streak: streakWithoutNotice, weeklyMission: null, xp: createEmptyXpAward() },
    })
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
      /**
       * 週のミッションで増えた救済は、連続日数のごほうびとして知らせない
       */
      earnedRescue: rescues.some((rescue) => rescue.reason === "streak" && rescue.earnedOn === today),
      isFirstOfDay,
      milestone: findStreakMilestone(streakSummary.current),
      rescuedDates: findRescuedDatesBefore(today, streakSummary.rescuedDates),
    }
    : streakWithoutNotice
  const weeklyMission = await findWeeklyMissionCompletedBy(
    { activity, studyDate: occurrence.studyDate, userId },
    { weeklyMissionRepository: repo.weeklyMissionRepository },
  )
  return ok({ occurredAt: occurrence.occurredAt, rewards: { path: { completedTiles: [] }, streak, weeklyMission, xp: occurrence.xp } })
}

/**
 * until 以前（until ちょうどを含む）の記録から、累計 XP を stats の xp.total と同じ数え方（活動の XP とユニットの完了の XP）で数える
 */
const countXpTotalUntil = async (
  input: { until: Date; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; learningRecordRepository: LearningRecordRepository },
): Promise<number> => {
  const [activityCounts, pathCompletions, pathUnits] = await Promise.all([
    repo.learningRecordRepository.countXpActivitiesUntil(input.userId, input.until, PRIMARY_READ),
    repo.learningRecordRepository.findPathCompletions(input.userId, PRIMARY_READ),
    listLearningPathUnits({ grammarContentRepository: repo.grammarContentRepository }),
  ])
  const completedUnits = listCompletedUnits({
    progress: resolveLearningPathProgress({
      completions: pathCompletions.filter((completion) => completion.completedAt.getTime() <= input.until.getTime()),
      units: pathUnits,
    }),
  })
  return calculateXpTotal({ ...activityCounts, completedUnitCount: completedUnits.length })
}

/**
 * 時刻が occurredAt の活動で earnedXp を得たとき、その活動で上がった先のレベルを返す。上がらなければ null。
 * 累計は活動の時刻までの記録で数える。活動が記録に無い（occurredAt が null）か、XP を得ていなければ数えずに null
 */
const findActivityLevelUp = async (
  { earnedXp, occurredAt, userId }: { earnedXp: number; occurredAt: Date | null; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; learningRecordRepository: LearningRecordRepository },
): Promise<number | null> => {
  if (occurredAt === null || earnedXp === 0) return null
  return findLevelUp({ earnedXp, totalXp: await countXpTotalUntil({ until: occurredAt, userId }, repo) })
}

/**
 * 活動 1 つの報酬（XP と連続学習日数）を返す。今日の最初の活動なら、連続日数の節目・今日増えた救済か・昨日まで続く救済で埋めた日も返す。
 * この活動で週のミッションを達成したなら、達成で救済が増えたかも返す（週は活動の学習日で決める）。この活動でレベルが上がったなら、上がった先のレベルも返す。
 * 長文の提出・文法の活動が記録に無ければ 404、単語帳の答えが無ければ XP 0 で返す。ユーザーが無ければ 401。
 * XP とレベルは保存せず記録から求める（レベルは活動の時刻までの記録で数える）ので、同じ活動について何度呼んでも同じ値を返す。連続日数とその日の最初の学習かは、呼んだ時点の今日（users.timezone）で決まる。
 * 学習パスのマスを返さないので、path.completedTiles はいつも空
 */
export const getLearningActivityRewards = async (
  input: { activity: LearningActivity; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    userRepository: UserRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const resolved = await resolveActivityRewards(
    input,
    {
      learningRecordRepository: repo.learningRecordRepository,
      streakRescueRepository: repo.streakRescueRepository,
      userRepository: repo.userRepository,
      weeklyMissionRepository: repo.weeklyMissionRepository,
    },
    deps,
  )
  if (!resolved.ok) return resolved
  const { occurredAt, rewards } = resolved.value
  const levelUp = await findActivityLevelUp(
    { earnedXp: rewards.xp.earned, occurredAt, userId: input.userId },
    { grammarContentRepository: repo.grammarContentRepository, learningRecordRepository: repo.learningRecordRepository },
  )
  return ok({ ...rewards, levelUp })
}

/**
 * 連続学習日数の救済を、活動を書いたトランザクション（input.tx）の中で使う・増やす。今日（input.today。活動の study_date）の直前の学ばなかった日に救済を使い、使った後の連続日数と救済の数が条件を満たせば 1 つ増やす。
 * 救済を使った日・増やしたかと、コミットの後に送るイベント（streak_rescue_used・streak_rescue_earned）を返す。ユーザーが消えていれば何もしない
 */
export const recordStreakRescue = async (
  input: { today: string; tx: TransactionContext; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository; streakRescueRepository: StreakRescueRepository; userRepository: UserRepository },
): Promise<RecordedStreakRescue> => {
  const { today, tx, userId } = input
  /**
   * users の行のロックで同じユーザーの活動を直列にするので、同時に届いた活動で救済を 2 回使わない
   */
  const isLocked = await repo.userRepository.lockUser(userId, tx)
  if (!isLocked) return { earned: false, events: [], usedDates: [] }
  /**
   * その日の 2 回目の活動からは何も変わらない（直前の空きは 1 回目で使い終え、増やすのは 1 日 1 つ）ので、学習した日を全部読まずに返す
   */
  if (await repo.learningRecordRepository.hasMultipleActivitiesOn(userId, today, tx)) {
    return { earned: false, events: [], usedDates: [] }
  }
  const [studyDates, rescues] = await Promise.all([
    repo.learningRecordRepository.findStudyDates(userId, { tx }),
    repo.streakRescueRepository.findByUserId(userId, { tx }),
  ])

  const rescueUses = planStreakRescue({ rescues, studyDates, today })
  if (rescueUses.length > 0) await repo.streakRescueRepository.markUsed(rescueUses, tx)

  /**
   * 使う前の行から求めても、今使った分（rescueUses と同じ日）を見込みとして数えるので、使った後の連続日数と残りの数になる。
   * 今日より後の学習した日（タイムゾーンを西に変えた直後）は数えない。その日に達した節目で、さかのぼって増やさないため
   */
  const studyDatesUntilToday = studyDates.filter((date) => date <= today)
  const streakSummary = calculateStreakWithRescues({ rescues, studyDates: studyDatesUntilToday, today })
  const earned = shouldEarnStreakRescue({ availableCount: streakSummary.availableRescueCount, current: streakSummary.current })
    && await repo.streakRescueRepository.insertEarned(userId, today, "streak", tx)
  const usedDates = rescueUses.map((use) => use.usedOn)
  const events = usedDates.map((usedOn): TrackEventInput => ({
    name: "streak_rescue_used",
    properties: { rescued_date: usedOn },
    source: "api",
    userId,
  }))
  if (earned) events.push({ name: "streak_rescue_earned", properties: { streak: streakSummary.current }, source: "api", userId })
  return { earned, events, usedDates }
}

/**
 * 予定（input.schedule）・文法の残り（今のプランで鍵のかかる章を除いた、まだ終えていない節と章末テスト）・今週終えた文法の数（input.completedGrammarCount）から、
 * 週のミッションの課題の数を決める。予定が null なら null。tx を渡すと、文法の進みと契約をそのトランザクションで読む。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
export const resolveWeeklyMissionTargets = async (
  input: { completedGrammarCount: number; schedule: StudySchedule | null; tx?: TransactionContext; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<WeeklyMissionCounts | null> => {
  const { schedule } = input
  if (!schedule) return null
  const [units, progressList, lockedChapterKeys] = await Promise.all([
    listLearningPathUnits({ grammarContentRepository: repo.grammarContentRepository }),
    repo.grammarProgressRepository.findProgressList(input.userId, { tx: input.tx }),
    findLockedGrammarChapterKeys(
      { tx: input.tx, userId: input.userId },
      { grammarContentRepository: repo.grammarContentRepository, userSubscriptionRepository: repo.userSubscriptionRepository },
      deps,
    ),
  ])
  const completedProgressKeys = new Set(progressList.filter((progress) => progress.completedAt !== null).map((progress) => progress.sectionKey))
  return buildWeeklyMissionTargets({
    completedGrammarCount: input.completedGrammarCount,
    remainingGrammarCount: countRemainingGrammarItems({ completedProgressKeys, lockedChapterKeys, units }),
    schedule,
  })
}

/**
 * weekStart の週のミッションの行を、予定（input.schedule）から決めた課題の数（resolveWeeklyMissionTargets）で作って返す。同じ週の行があればその行を返し、予定が null なら作らずに null。
 * プランは、活動の時刻（input.now）での契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める
 */
const createWeeklyMission = async (
  input: { completedGrammarCount: number; now: Date; schedule: StudySchedule | null; tx: TransactionContext; userId: number; weekStart: string },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    userSubscriptionRepository: UserSubscriptionRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { promoProUntil: Date | null },
): Promise<WeeklyMission | null> => {
  const targets = await resolveWeeklyMissionTargets(
    { completedGrammarCount: input.completedGrammarCount, schedule: input.schedule, tx: input.tx, userId: input.userId },
    {
      grammarContentRepository: repo.grammarContentRepository,
      grammarProgressRepository: repo.grammarProgressRepository,
      userSubscriptionRepository: repo.userSubscriptionRepository,
    },
    { now: input.now, promoProUntil: deps.promoProUntil },
  )
  if (!targets) return null
  return repo.weeklyMissionRepository.insertIfAbsent({ targets, userId: input.userId, weekStart: input.weekStart }, input.tx)
}

/**
 * 週のミッションを、活動を書いたトランザクション（input.tx）の中で記録する。その週（input.today〈活動の study_date〉の月曜〜日曜）の行が無ければ今の予定から課題の数を決めて作り、
 * 今週の活動の数が全部の課題に届いたら達成を書いて、救済を持てる数の上限より少なければ 1 つ増やす（reason は weekly_mission）。達成の時刻は活動の時刻（input.now）にする。
 * コミットの後に送るイベント（weekly_mission_completed）を返す。達成済みの週・行も予定も無いユーザー・消えたユーザーでは何もしない。
 * promoProUntil は全員 Pro の期間の終わり（無ければ null）
 */
export const recordWeeklyMission = async (
  input: { activity: LearningActivity; now: Date; today: string; tx: TransactionContext; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    userGoalRepository: UserGoalRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { promoProUntil: Date | null },
): Promise<RecordedWeeklyMission> => {
  const { today, tx, userId } = input
  /**
   * users の行のロックで同じユーザーの活動を直列にするので、同じ週に 2 回達成せず、救済を上限より多く増やさない
   */
  const isLocked = await repo.userRepository.lockUser(userId, tx)
  if (!isLocked) return { events: [] }
  const week = getWeekRange(today)
  const existingMission = await repo.weeklyMissionRepository.findByWeek(userId, week.start, { tx })
  if (existingMission?.completedAt) return { events: [] }
  const userGoal = existingMission ? null : await repo.userGoalRepository.findByUserId(userId, { tx })
  /**
   * 行の無い週に予定も無ければ課題を決められないので、今週の数を数えずに返す
   */
  if (!existingMission && !userGoal?.studySchedule) return { events: [] }

  const counts = await repo.learningRecordRepository.countWeeklyMissionActivities(userId, { from: week.start, to: week.end }, { tx })
  const mission = existingMission ?? await createWeeklyMission(
    { completedGrammarCount: counts.grammar, now: input.now, schedule: userGoal?.studySchedule ?? null, tx, userId, weekStart: week.start },
    {
      grammarContentRepository: repo.grammarContentRepository,
      grammarProgressRepository: repo.grammarProgressRepository,
      userSubscriptionRepository: repo.userSubscriptionRepository,
      weeklyMissionRepository: repo.weeklyMissionRepository,
    },
    deps,
  )
  if (!mission || !isWeeklyMissionCompleted(mission.targets, counts)) return { events: [] }

  const rescues = await repo.streakRescueRepository.findByUserId(userId, { tx })
  const availableCount = rescues.filter((rescue) => rescue.usedOn === null).length
  const rescueEarned = canEarnStreakRescue(availableCount)
    && await repo.streakRescueRepository.insertEarned(userId, today, "weekly_mission", tx)
  await repo.weeklyMissionRepository.markCompleted(
    mission.id,
    { completedActivityKey: buildLearningActivityKey(input.activity), completedAt: input.now, rescueEarned },
    tx,
  )
  return {
    events: [{
      name: "weekly_mission_completed",
      /**
       * イベントの値は数か文字列だけなので、救済が増えたかは 1 / 0 にする
       */
      properties: { rescue_earned: rescueEarned ? 1 : 0, week_start: week.start },
      source: "api",
      userId,
    }],
  }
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
 * 文法の活動で学習パスのマスを、活動を保存したトランザクション（input.tx）の中で埋め、埋めたマスを埋めた順に、コミットの後に送るイベントと合わせて返す。
 * 取り残しのマスと現在地のマスのうち、活動の節・章のマスは活動で、棚で先に終えていた節・章末テストのマスは活動なしで、埋めるマスが無くなるまで続けて埋める（活動のマスの前でも後でも）。
 * 現在地は、今のプランで鍵のかかるユニット（input.lockedUnitKeys。文法の章のキー）を飛ばして決める
 */
export const recordGrammarPathActivity = async (
  input: { activity: GrammarActivity; lockedUnitKeys: ReadonlySet<string>; tx: TransactionContext; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningPathRepository: LearningPathRepository
  },
): Promise<RecordedGrammarPathActivity> => {
  const { activity, tx, userId } = input
  const pathActivityFacts = convertGrammarActivityToPathFacts(activity)
  if (!pathActivityFacts) return { completedTiles: [], events: [] }
  const [units, completions, progressList] = await Promise.all([
    listLearningPathUnits({ grammarContentRepository: repo.grammarContentRepository }),
    repo.learningPathRepository.findCompletions(userId, { tx }),
    repo.grammarProgressRepository.findProgressList(userId, { tx }),
  ])

  const completedGrammarKeys = new Set(progressList.filter((row) => row.completedAt !== null).map((row) => row.sectionKey))
  const tileCount = units.reduce((sum, unit) => sum + unit.tiles.length, 0)
  const filledCompletions: LearningPathCompletion[] = []
  /**
   * マスの数を上限にする（定義やデータが壊れていても止まるように、while (true) にしない）
   */
  for (let count = 0; count < tileCount; count += 1) {
    const progress = resolveLearningPathProgress({ completions: [...completions, ...filledCompletions], lockedUnitKeys: input.lockedUnitKeys, units })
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
        userId,
      }],
      tx,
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
      userId,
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
  input: { activity: GrammarPathActivity; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    learningPathRepository: LearningPathRepository
    learningRecordRepository: LearningRecordRepository
  },
): Promise<CompletedTileView[]> => {
  const [activityFacts, units, completions] = await Promise.all([
    repo.learningRecordRepository.findGrammarActivityFacts(input.userId, input.activity.clientActivityId, PRIMARY_READ),
    listLearningPathUnits({ grammarContentRepository: repo.grammarContentRepository }),
    repo.learningPathRepository.findCompletions(input.userId, PRIMARY_READ),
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
 * 文法の節の完了・章末テストの採点の報酬を返す。getLearningActivityRewards（XP・連続日数・週のミッション）に、この活動で埋めたマスと、終えたユニットごとの完了の XP（内訳の最後）を足し、
 * ユニットの完了の XP を含めてレベルが上がったかを決める
 */
export const getGrammarPathActivityRewards = async (
  input: { activity: GrammarPathActivity; userId: number },
  repo: {
    grammarContentRepository: GrammarContentRepository
    learningPathRepository: LearningPathRepository
    learningRecordRepository: LearningRecordRepository
    streakRescueRepository: StreakRescueRepository
    userRepository: UserRepository
    weeklyMissionRepository: WeeklyMissionRepository
  },
  deps: { now: Date },
): Promise<Result<LearningActivityRewardsView>> => {
  const resolved = await resolveActivityRewards(
    input,
    {
      learningRecordRepository: repo.learningRecordRepository,
      streakRescueRepository: repo.streakRescueRepository,
      userRepository: repo.userRepository,
      weeklyMissionRepository: repo.weeklyMissionRepository,
    },
    deps,
  )
  if (!resolved.ok) return resolved
  const { occurredAt, rewards } = resolved.value
  /**
   * 累計は埋めたマスに依らないので、マスと並べて数える（XP を得なかった活動でも数える）
   */
  const [completedTiles, totalXpUntilActivity] = await Promise.all([
    findGrammarPathCompletedTiles(
      input,
      {
        grammarContentRepository: repo.grammarContentRepository,
        learningPathRepository: repo.learningPathRepository,
        learningRecordRepository: repo.learningRecordRepository,
      },
    ),
    occurredAt === null
      ? null
      : countXpTotalUntil(
        { until: occurredAt, userId: input.userId },
        { grammarContentRepository: repo.grammarContentRepository, learningRecordRepository: repo.learningRecordRepository },
      ),
  ])
  const unitCompletionXps = completedTiles.filter((tile) => tile.isUnitCompleted).map(() => calculateUnitCompletionXp())
  const xp = mergeXpAwards([rewards.xp, ...unitCompletionXps])
  return ok({
    ...rewards,
    levelUp: totalXpUntilActivity === null ? null : findLevelUp({ earnedXp: xp.earned, totalXp: totalXpUntilActivity }),
    path: { completedTiles },
    xp,
  })
}
