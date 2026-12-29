import {
  type AccuracyCount,
  addDaysToDate,
  buildStudyHistoryDays,
  buildWeeklyStudyPlanDays,
  calculateAccuracyPercent,
  calculateLevelProgress,
  calculateStreakWithRescues,
  calculateXpTotal,
  type CalendarLevel,
  calculateWeeklyStudyMinutes,
  convertStudySecondsToLevel,
  countDaysBetween,
  findLowestAccuracy,
  getWeekRange,
  type GrammarCatalog,
  type GrammarSectionStudy,
  type GrammarTestStudy,
  isPlannedStudyDate,
  type LevelProgress,
  isWeeklyMissionCompleted,
  listCompletedUnits,
  listStreakMilestoneStatuses,
  listWeeklyMissionItems,
  type PathUnitProgress,
  QUESTION_TYPES,
  type QuestionType,
  type SavedStudySchedule,
  STREAK_RESCUE_EARN_INTERVAL,
  STREAK_RESCUE_MAX,
  type StreakMilestoneStatus,
  type StudyPlanDay,
  type StudyHistoryEntry,
  type StudySchedule,
  type SubmittedReadingAttempt,
  type User,
  type UserGoal,
  type VocabularyStudyDay,
  type WeeklyMission,
  type WeeklyMissionItem,
  type WeekRange,
} from "@repo/domain"
import { badRequestError, err, ok, Result, unauthorizedError } from "@repo/errors"

import { listLearningPathUnits, resolveLearningPathProgress } from "../lib/learning-path"
import { formatDateInTimeZone, formatTimeInTimeZone } from "../lib/time-zone"
import type {
  DailyStudySummary,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  SubmittedAttempt,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../repository"

import { resolveWeeklyMissionTargets } from "./learning-activity-service"

const CALENDAR_MAX_DAYS = 366

/**
 * 年表示の列数（1 列 = 月曜始まりの 1 週）
 */
const CALENDAR_YEAR_WEEK_COUNT = 53

const RECENT_ATTEMPT_LIMIT = 5

/**
 * 連続学習日数の区画に並べる直近の日数（今日を含む）
 */
const STREAK_CALENDAR_DAY_COUNT = 14

const SECONDS_PER_MINUTE = 60

/**
 * 設問が 0 問なら accuracyPercent は null（四捨五入した整数 %）
 */
export type Accuracy = AccuracyCount & { accuracyPercent: number | null }

export type LearningRecordAttemptView = Pick<
  SubmittedReadingAttempt,
  "id" | "correctCount" | "elapsedSeconds" | "isOvertime" | "passageId" | "questionCount" | "studyDate" | "submittedAt"
> & {
  /**
   * 提出時刻 HH:mm（リクエスト時点の users.timezone）
   */
  submittedTime: string
  title: string
  /**
   * 訳の表示・単語の意味・読み上げのどれかを 1 回以上使った
   */
  usedAssist: boolean
}

export type GoalProgressView = Pick<UserGoal, "goalText" | "targetDate"> & {
  /**
   * targetDate − 今日。過ぎていれば負、目標日が無ければ null
   */
  daysLeft: number | null
  isWeeklyAchieved: boolean
  /**
   * 予定から出すので minutes。予定が無ければ null
   */
  weeklyMetric: "minutes" | null
  /**
   * 今週の学習秒数 ÷ 60 の切り捨て。予定が無ければ null
   */
  weeklyProgress: number | null
  /**
   * 分。予定が無ければ null
   */
  weeklyTarget: number | null
}

/**
 * 今週の予定と実績（月曜〜日曜の 7 日）
 */
export type WeeklyStudyPlanView = Pick<StudySchedule, "dailyMinutes"> & { days: StudyPlanDay[] }

/**
 * 今週の週のミッション。missions は listWeeklyMissionItems で出した課題ごとの進み、isReached は今週の数が全部の課題の数に届いたか、rescueEarned は達成で救済が増えたか（未達成なら false）
 */
export type WeeklyMissionView = Pick<WeeklyMission, "rescueEarned"> & { isCompleted: boolean; isReached: boolean; missions: WeeklyMissionItem[] }

export type UserStats = {
  goal: GoalProgressView | null
  hasStudyRecord: boolean
  noAssist: Accuracy
  recentAttempts: LearningRecordAttemptView[]
  streak: {
    current: number
    longest: number
    milestones: StreakMilestoneStatus[]
    /**
     * 直近 14 日（今日が末尾）
     */
    recentDays: { date: string; hasStudied: boolean; isRescued: boolean }[]
    rescueEarnIntervalDays: number
    rescuesAvailable: number
    rescuesMax: number
  }
  today: string
  totals: Accuracy & { attemptCount: number; passageCount: number; studySeconds: number }
  /**
   * QUESTION_TYPES の順
   */
  typeAccuracy: (Accuracy & { type: QuestionType })[]
  weakestQuestionType: QuestionType | null
  /**
   * 予定も今週の週のミッションも無ければ null
   */
  weeklyMission: WeeklyMissionView | null
  /**
   * 予定が無ければ null
   */
  weeklyPlan: WeeklyStudyPlanView | null
  xp: { levelProgress: LevelProgress; thisWeek: number; total: number }
}

export type CalendarDayView = DailyStudySummary & { isPlanned: boolean; level: CalendarLevel }

export type UserCalendar = {
  days: CalendarDayView[]
  from: string
  to: string
  today: string
}

export type UserAttempts = {
  attempts: LearningRecordAttemptView[]
  nextCursor: number | null
}

/**
 * 学習履歴の 1 行。time は文法・単語帳の行の最後の活動の時刻 HH:mm（リクエスト時点の users.timezone）。
 * 文法の行の title は、今のカタログに無い（見えない章の）節・章末テストなら null
 */
export type StudyHistoryEntryView =
  | (LearningRecordAttemptView & { kind: "reading" })
  | (Omit<GrammarSectionStudy, "lastActivityAt"> & { time: string; title: string | null })
  | (Omit<GrammarTestStudy, "lastActivityAt"> & { time: string; title: string | null })
  | (Omit<VocabularyStudyDay, "lastReviewedAt"> & { kind: "vocabulary"; time: string })

export type StudyHistoryDayView = { date: string; entries: StudyHistoryEntryView[]; studySeconds: number }

export type UserStudyHistory = {
  days: StudyHistoryDayView[]
  /**
   * 返した最後の日。続きが無ければ null
   */
  nextCursor: string | null
}

/**
 * ユーザーを引いて返す。無ければ 401
 */
const findUser = async (userId: number, repo: { userRepository: UserRepository }): Promise<Result<User>> => {
  const user = await repo.userRepository.findById(userId)
  /**
   * 「今日」を求めるのにタイムゾーンが要るため、読み取りの API でもユーザーが無ければ 401 にする
   * （削除済みユーザーの access token）
   */
  if (!user) return err(unauthorizedError("User not found"))
  return ok(user)
}

/**
 * 目標の予定に、予定を最後に変えた日（timeZone での日付）を添えて返す。目標か予定が無ければ null
 */
const resolveSavedStudySchedule = (goal: UserGoal | null, timeZone: string): SavedStudySchedule | null =>
  goal?.studySchedule ? { savedDate: formatDateInTimeZone(goal.studyScheduleUpdatedAt, timeZone), schedule: goal.studySchedule } : null

/**
 * 正答数と設問の数に、正答率（四捨五入した整数 %）を足して返す。設問が 0 問なら正答率は null
 */
const calculateAccuracy = (count: AccuracyCount): Accuracy => ({
  accuracyPercent: calculateAccuracyPercent(count),
  correctCount: count.correctCount,
  questionCount: count.questionCount,
})

/**
 * 提出済みの挑戦を学習記録の 1 行にする。提出時刻は timeZone の HH:mm にし、訳・単語の意味・読み上げのどれかを使ったかを usedAssist にする
 */
const convertSubmittedAttemptToView = (attempt: SubmittedAttempt, timeZone: string): LearningRecordAttemptView => ({
  id: attempt.id,
  correctCount: attempt.correctCount,
  elapsedSeconds: attempt.elapsedSeconds,
  isOvertime: attempt.isOvertime,
  passageId: attempt.passageId,
  questionCount: attempt.questionCount,
  studyDate: attempt.studyDate,
  submittedAt: attempt.submittedAt,
  submittedTime: formatTimeInTimeZone(attempt.submittedAt, timeZone),
  title: attempt.passageTitle,
  usedAssist:
    attempt.translatedBlockCount > 0
    || attempt.translatedQuestionCount > 0
    || attempt.wordLookupCount > 0
    || attempt.listenedBlockCount > 0,
})

/**
 * 目標の進み具合（目標日までの日数・今週の進み・週の目標を達成したか）を、今週の日ごとの集計（weekDays）から求める。週の目標は予定から出し、予定が無ければ weeklyProgress は null で未達成
 */
const calculateGoalProgress = (goal: UserGoal, weekDays: DailyStudySummary[], today: string): GoalProgressView => {
  const daysLeft = goal.targetDate === null ? null : countDaysBetween(today, goal.targetDate)
  const base = { daysLeft, goalText: goal.goalText, targetDate: goal.targetDate }
  if (goal.studySchedule === null) {
    return { ...base, isWeeklyAchieved: false, weeklyMetric: null, weeklyProgress: null, weeklyTarget: null }
  }
  const weeklyMinutes = calculateWeeklyStudyMinutes(goal.studySchedule)
  /**
   * 表示する分は切り捨て（web / mobile の分の表示と同じ）。達成は表示の丸めに左右されないよう秒で判定する
   */
  const studySeconds = weekDays.reduce((sum, day) => sum + day.studySeconds, 0)
  return {
    ...base,
    isWeeklyAchieved: studySeconds >= weeklyMinutes * SECONDS_PER_MINUTE,
    weeklyMetric: "minutes",
    weeklyProgress: Math.floor(studySeconds / SECONDS_PER_MINUTE),
    weeklyTarget: weeklyMinutes,
  }
}

/**
 * week の週に終えた学習パスのユニットを数える。ユニットが終わった日は、最後のマスが埋まった時刻の timeZone での日付
 */
const countUnitsCompletedInWeek = (units: readonly PathUnitProgress[], timeZone: string, week: WeekRange): number =>
  units.filter((unit) => {
    if (unit.completedAt === null) return false
    const completedDate = formatDateInTimeZone(unit.completedAt, timeZone)
    return completedDate >= week.start && completedDate <= week.end
  }).length

/**
 * 今週（input.week）の週のミッションの課題と進み・全部の課題に届いたかを返す。課題の数は今週の行（mission）があればその数、無ければ今の予定（input.schedule）から決めた数で、進みは今週の活動の数。
 * 行も予定も無ければ null。行は作らない。promoProUntil は全員 Pro の期間の終わり（無ければ null）
 */
const resolveWeeklyMissionView = async (
  input: { mission: WeeklyMission | null; schedule: StudySchedule | null; userId: number; week: WeekRange },
  repo: {
    grammarContentRepository: GrammarContentRepository
    grammarProgressRepository: GrammarProgressRepository
    learningRecordRepository: LearningRecordRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<WeeklyMissionView | null> => {
  const { mission } = input
  if (!mission && !input.schedule) return null
  const counts = await repo.learningRecordRepository.countWeeklyMissionActivities(input.userId, { from: input.week.start, to: input.week.end })
  const targets = mission?.targets ?? await resolveWeeklyMissionTargets(
    { completedGrammarCount: counts.grammar, schedule: input.schedule, userId: input.userId },
    {
      grammarContentRepository: repo.grammarContentRepository,
      grammarProgressRepository: repo.grammarProgressRepository,
      userSubscriptionRepository: repo.userSubscriptionRepository,
    },
    deps,
  )
  if (!targets) return null
  return {
    isCompleted: mission !== null && mission.completedAt !== null,
    isReached: isWeeklyMissionCompleted(targets, counts),
    missions: listWeeklyMissionItems(targets, counts),
    rescueEarned: mission?.rescueEarned ?? false,
  }
}

/**
 * マイページの学習の統計（学習したことがあるか・連続学習日数と直近 14 日の学習・救済・合計と支援なしの正答率・設問の種類ごとの正答率と一番苦手な種類・直近の提出・目標の進み具合・今週の予定と実績・今週の週のミッション・XP）を返す。ユーザーが無ければ 401。
 * 「今日」「今週」はリクエスト時点の users.timezone で求める。集計そのものは study_date だけで決まり、タイムゾーン変換はしない。promoProUntil は全員 Pro の期間の終わり（無ければ null）
 */
export const getUserStats = async (
  userId: number,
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
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Result<UserStats>> => {
  const userResult = await findUser(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const user = userResult.value

  const today = formatDateInTimeZone(deps.now, user.timezone)
  const week = getWeekRange(today)
  const [
    studyDates,
    weekDays,
    totals,
    noAssist,
    accuracyCountsByType,
    recentAttempts,
    goal,
    xpActivities,
    weekXpActivities,
    pathCompletions,
    pathUnits,
    rescues,
    weeklyMission,
  ] = await Promise.all([
    repo.learningRecordRepository.findStudyDates(userId),
    repo.learningRecordRepository.summarizeByDate(userId, { from: week.start, to: week.end }),
    repo.learningRecordRepository.summarizeTotals(userId),
    repo.learningRecordRepository.summarizeNoAssistAccuracy(userId),
    repo.learningRecordRepository.summarizeAccuracyByQuestionType(userId),
    repo.learningRecordRepository.findSubmittedAttempts(userId, { limit: RECENT_ATTEMPT_LIMIT }),
    repo.userGoalRepository.findByUserId(userId),
    repo.learningRecordRepository.countXpActivities(userId),
    repo.learningRecordRepository.countXpActivities(userId, { from: week.start, to: week.end }),
    repo.learningRecordRepository.findPathCompletions(userId),
    listLearningPathUnits({ grammarContentRepository: repo.grammarContentRepository }),
    repo.streakRescueRepository.findByUserId(userId),
    repo.weeklyMissionRepository.findByWeek(userId, week.start),
  ])
  const weeklyMissionView = await resolveWeeklyMissionView(
    { mission: weeklyMission, schedule: goal?.studySchedule ?? null, userId, week },
    {
      grammarContentRepository: repo.grammarContentRepository,
      grammarProgressRepository: repo.grammarProgressRepository,
      learningRecordRepository: repo.learningRecordRepository,
      userSubscriptionRepository: repo.userSubscriptionRepository,
    },
    deps,
  )
  const completedUnits = listCompletedUnits({ progress: resolveLearningPathProgress({ completions: pathCompletions, units: pathUnits }) })
  const savedSchedule = resolveSavedStudySchedule(goal, user.timezone)

  const streakSummary = calculateStreakWithRescues({ rescues, studyDates, today })
  const xpTotal = calculateXpTotal({ ...xpActivities, completedUnitCount: completedUnits.length })
  const studyDateSet = new Set(studyDates)
  const streakRescuedDateSet = new Set(streakSummary.rescuedDates)
  const streakCalendarDays = Array.from({ length: STREAK_CALENDAR_DAY_COUNT }, (_, index) => {
    const date = addDaysToDate(today, index - (STREAK_CALENDAR_DAY_COUNT - 1))
    const hasStudied = studyDateSet.has(date)
    return { date, hasStudied, isRescued: !hasStudied && streakRescuedDateSet.has(date) }
  })

  const accuracyCountByType = new Map(accuracyCountsByType.map((count) => [count.type, count]))
  const typeCounts = QUESTION_TYPES.map((type) => ({
    correctCount: accuracyCountByType.get(type)?.correctCount ?? 0,
    questionCount: accuracyCountByType.get(type)?.questionCount ?? 0,
    type,
  }))

  return ok({
    goal: goal === null ? null : calculateGoalProgress(goal, weekDays, today),
    hasStudyRecord: studyDates.length > 0,
    noAssist: calculateAccuracy(noAssist),
    recentAttempts: recentAttempts.map((attempt) => convertSubmittedAttemptToView(attempt, user.timezone)),
    streak: {
      current: streakSummary.current,
      longest: streakSummary.longest,
      milestones: listStreakMilestoneStatuses(streakSummary),
      recentDays: streakCalendarDays,
      rescueEarnIntervalDays: STREAK_RESCUE_EARN_INTERVAL,
      rescuesAvailable: streakSummary.availableRescueCount,
      rescuesMax: STREAK_RESCUE_MAX,
    },
    today,
    totals: {
      ...calculateAccuracy(totals),
      attemptCount: totals.attemptCount,
      passageCount: totals.passageCount,
      studySeconds: totals.studySeconds,
    },
    typeAccuracy: typeCounts.map((count) => ({ ...calculateAccuracy(count), type: count.type })),
    /**
     * typeCounts は QUESTION_TYPES の順なので、同率なら QUESTION_TYPES の順で先の種類
     */
    weakestQuestionType: findLowestAccuracy(typeCounts)?.type ?? null,
    weeklyMission: weeklyMissionView,
    weeklyPlan: savedSchedule === null
      ? null
      : { dailyMinutes: savedSchedule.schedule.dailyMinutes, days: buildWeeklyStudyPlanDays(savedSchedule, week, weekDays) },
    xp: {
      levelProgress: calculateLevelProgress(xpTotal),
      thisWeek: calculateXpTotal({ ...weekXpActivities, completedUnitCount: countUnitsCompletedInWeek(completedUnits, user.timezone, week) }),
      total: xpTotal,
    },
  })
}

/**
 * 学習カレンダーの期間を省略したときの範囲（年表示。今日まで、月曜始まりの 53 列に収まる日数）を返す。from は最初の列の月曜と今日の 365 日前の遅い方
 */
const resolveDefaultCalendarRange = (today: string): { from: string; to: string } => {
  const firstColumnStart = addDaysToDate(getWeekRange(today).start, -7 * (CALENDAR_YEAR_WEEK_COUNT - 1))
  /**
   * 最初の列の月曜から数えると 367〜371 日になりうるので、366 日を超えないよう今日の 365 日前より前には広げない
   */
  const earliestFrom = addDaysToDate(today, -(CALENDAR_MAX_DAYS - 1))
  return { from: firstColumnStart > earliestFrom ? firstColumnStart : earliestFrom, to: today }
}

/**
 * 学習カレンダーとして、from〜to の全日の学習の集計と色の段階（level）と予定した日か（isPlanned）を、学習していない日も level 0 で返す。to は未来でもよい。
 * 期間を省略すれば年表示の範囲にする。from・to の片方だけ・from が to より後・366 日を超える期間は 400、ユーザーが無ければ 401
 */
export const getUserCalendar = async (
  input: { from?: string; to?: string; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository; userGoalRepository: UserGoalRepository; userRepository: UserRepository },
  deps: { now: Date },
): Promise<Result<UserCalendar>> => {
  const { userId } = input
  if ((input.from === undefined) !== (input.to === undefined)) {
    return err(badRequestError("from and to must be specified together"))
  }
  if (input.from !== undefined && input.to !== undefined) {
    const dayCount = countDaysBetween(input.from, input.to) + 1
    if (dayCount < 1) return err(badRequestError("from must be on or before to"))
    if (dayCount > CALENDAR_MAX_DAYS) return err(badRequestError(`The range must be at most ${CALENDAR_MAX_DAYS} days`))
  }

  const userResult = await findUser(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const user = userResult.value
  const today = formatDateInTimeZone(deps.now, user.timezone)

  const { from, to } = input.from !== undefined && input.to !== undefined
    ? { from: input.from, to: input.to }
    : resolveDefaultCalendarRange(today)
  const [summaries, goal] = await Promise.all([
    repo.learningRecordRepository.summarizeByDate(userId, { from, to }),
    repo.userGoalRepository.findByUserId(userId),
  ])
  const savedSchedule = resolveSavedStudySchedule(goal, user.timezone)
  const summaryByDate = new Map(summaries.map((summary) => [summary.date, summary]))

  const days = Array.from({ length: countDaysBetween(from, to) + 1 }, (_, index): CalendarDayView => {
    const date = addDaysToDate(from, index)
    const summary = summaryByDate.get(date)
    const studySeconds = summary?.studySeconds ?? 0
    /**
     * 学習した日（summarizeByDate が返す日）は、秒数が 0 でも段階 1 にする（単語帳を 1 秒未満ずつ答えた日も色を付ける）
     */
    const level = summary ? (Math.max(convertStudySecondsToLevel(studySeconds), 1) as CalendarLevel) : 0
    return {
      attemptCount: summary?.attemptCount ?? 0,
      cardCount: summary?.cardCount ?? 0,
      correctCount: summary?.correctCount ?? 0,
      date,
      grammarSectionCount: summary?.grammarSectionCount ?? 0,
      grammarTestCount: summary?.grammarTestCount ?? 0,
      isPlanned: isPlannedStudyDate(savedSchedule, date),
      level,
      questionCount: summary?.questionCount ?? 0,
      rememberedCount: summary?.rememberedCount ?? 0,
      studySeconds,
    }
  })

  return ok({ days, from, to, today })
}

/**
 * ユーザーの提出済みの挑戦を新しい順に limit 件（date を渡せばその学習日だけ、cursor を渡せばその続き）返し、続きがあれば次の cursor（返した最後の挑戦の ID）も返す。ユーザーが無ければ 401
 */
export const getUserAttempts = async (
  input: { cursor?: number; date?: string; limit: number; userId: number },
  repo: { learningRecordRepository: LearningRecordRepository; userRepository: UserRepository },
): Promise<Result<UserAttempts>> => {
  const userResult = await findUser(input.userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const user = userResult.value

  const submittedAttempts = await repo.learningRecordRepository.findSubmittedAttempts(input.userId, {
    cursor: input.cursor,
    date: input.date,
    limit: input.limit + 1,
  })
  const page = submittedAttempts.slice(0, input.limit)
  const hasNext = submittedAttempts.length > input.limit

  return ok({
    attempts: page.map((attempt) => convertSubmittedAttemptToView(attempt, user.timezone)),
    nextCursor: hasNext ? page[page.length - 1].id : null,
  })
}

/**
 * 文法の節と章末テストのキーから、その題名を引く Map を作る
 */
const buildGrammarTitleByKey = (catalog: GrammarCatalog): Map<string, string> =>
  new Map(
    catalog.parts.flatMap((part) => part.chapters).flatMap((chapter) => [
      ...chapter.sections.map((section) => [section.key, section.title] as const),
      [chapter.test.key, chapter.test.title] as const,
    ]),
  )

/**
 * 学習した日（昇順）から、before より前の日を新しい順に limit 日選ぶ。より前の日が残っていれば hasNext を true にする
 */
const selectStudyHistoryDates = (studyDates: readonly string[], query: { before?: string; limit: number }): { dates: string[]; hasNext: boolean } => {
  const { before } = query
  const candidates = before === undefined ? studyDates : studyDates.filter((date) => date < before)
  return {
    dates: candidates.slice(Math.max(candidates.length - query.limit, 0)).reverse(),
    hasNext: candidates.length > query.limit,
  }
}

/**
 * 学習履歴の 1 行を、題名と時刻（timeZone の HH:mm）を付けた表示の形にする
 */
const convertStudyHistoryEntryToView = (
  entry: StudyHistoryEntry<LearningRecordAttemptView>,
  grammarTitleByKey: Map<string, string>,
  timeZone: string,
): StudyHistoryEntryView => {
  switch (entry.kind) {
  case "reading":
    return { ...entry.attempt, kind: "reading" }
  case "grammar_section":
  case "grammar_test": {
    const { lastActivityAt, ...study } = entry
    return { ...study, time: formatTimeInTimeZone(lastActivityAt, timeZone), title: grammarTitleByKey.get(entry.sectionKey) ?? null }
  }
  case "vocabulary": {
    const { lastReviewedAt, ...study } = entry
    return { ...study, time: formatTimeInTimeZone(lastReviewedAt, timeZone) }
  }
  }
}

/**
 * ユーザーの学習履歴（読解の提出・文法の活動・単語帳の答え）を、学習した日ごとに新しい順で返す。date を渡せばその日だけ、
 * 渡さなければ before より前の学習した日を limit 日ずつ返し、続きがあれば次の cursor（返した最後の日）も返す。ユーザーが無ければ 401
 */
export const getUserStudyHistory = async (
  input: { before?: string; date?: string; limit: number; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; learningRecordRepository: LearningRecordRepository; userRepository: UserRepository },
): Promise<Result<UserStudyHistory>> => {
  const { userId } = input
  const userResult = await findUser(userId, { userRepository: repo.userRepository })
  if (!userResult.ok) return userResult
  const user = userResult.value

  const page = input.date === undefined
    ? selectStudyHistoryDates(await repo.learningRecordRepository.findStudyDates(userId), { before: input.before, limit: input.limit })
    : { dates: [input.date], hasNext: false }
  if (page.dates.length === 0) return ok({ days: [], nextCursor: null })
  /**
   * 選んだ日は学習した日の連続した並びなので、最初と最後の日の範囲にある活動は選んだ日のものだけ
   */
  const range = { from: page.dates[page.dates.length - 1], to: page.dates[0] }

  const [attempts, grammarRecords, vocabularyDays, catalog] = await Promise.all([
    repo.learningRecordRepository.findSubmittedAttempts(userId, { range }),
    repo.learningRecordRepository.findGrammarStudyRecords(userId, range),
    repo.learningRecordRepository.summarizeVocabularyByDate(userId, range),
    repo.grammarContentRepository.getCatalog(),
  ])
  const grammarTitleByKey = buildGrammarTitleByKey(catalog)
  const days = buildStudyHistoryDays({
    attempts: attempts.map((attempt) => convertSubmittedAttemptToView(attempt, user.timezone)),
    grammarRecords,
    vocabularyDays,
  })

  return ok({
    days: days.map((day) => ({
      date: day.date,
      entries: day.entries.map((entry) => convertStudyHistoryEntryToView(entry, grammarTitleByKey, user.timezone)),
      studySeconds: day.studySeconds,
    })),
    nextCursor: page.hasNext ? range.from : null,
  })
}
