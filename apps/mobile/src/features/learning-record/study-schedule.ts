import { DEFAULT_STUDY_DAILY_MINUTES, type GetUserGoalResponse, STUDY_WEEKDAYS } from "@repo/api-schema"

type Goal = GetUserGoalResponse["goal"]

type StudySchedule = NonNullable<NonNullable<Goal>["study_schedule"]>

type StudyWeekday = StudySchedule["weekdays"][number]

export type StudyDailyMinutes = StudySchedule["daily_minutes"]

/**
 * 予定の入力の state（学ぶ曜日と 1 日の分数）
 */
export type StudySchedulePlan = {
  dailyMinutes: StudyDailyMinutes
  /**
   * 月曜からの順。空なら予定なし
   */
  weekdays: StudyWeekday[]
}

/**
 * 設定の画面の予定の初めの値を、保存済みの目標から決める。予定が無ければ曜日を選ばず（予定なし）、1 日の分数は既定にする
 */
export const resolveStudySchedulePlan = (goal: Goal): StudySchedulePlan => {
  const schedule = goal?.study_schedule ?? null
  if (schedule === null) return { dailyMinutes: DEFAULT_STUDY_DAILY_MINUTES, weekdays: [] }
  return { dailyMinutes: schedule.daily_minutes, weekdays: schedule.weekdays }
}

/**
 * 学ぶ曜日を ISO の曜日番号（月曜が 1、日曜が 7）にして返す
 */
export const convertStudyWeekdaysToIsoWeekdays = (weekdays: readonly StudyWeekday[]): number[] =>
  weekdays.map(weekday => STUDY_WEEKDAYS.indexOf(weekday) + 1)

/**
 * ISO の曜日番号（月曜が 1、日曜が 7）の曜日の選択を切り替えた後の学ぶ曜日を、月曜からの順で返す
 */
export const toggleStudyWeekday = (weekdays: readonly StudyWeekday[], isoWeekday: number): StudyWeekday[] =>
  STUDY_WEEKDAYS.filter((weekday, index) => (index + 1 === isoWeekday ? !weekdays.includes(weekday) : weekdays.includes(weekday)))

/**
 * 予定から出る週の目標を「週に 70 分（毎日 10 分）」「週に 30 分（3 日 × 10 分）」の文にする。曜日を選んでいるときだけ呼ぶ
 */
export const formatWeeklyStudyPlan = (plan: StudySchedulePlan): string => {
  const weeklyMinutes = plan.weekdays.length * plan.dailyMinutes
  const breakdown = plan.weekdays.length === STUDY_WEEKDAYS.length
    ? `毎日 ${plan.dailyMinutes} 分`
    : `${plan.weekdays.length} 日 × ${plan.dailyMinutes} 分`
  return `週に ${weeklyMinutes} 分（${breakdown}）`
}

/**
 * 予定の入力を api に送る予定の形にする。曜日を 1 つも選んでいなければ null（予定なし）
 */
export const convertStudySchedulePlanToRequest = (plan: StudySchedulePlan): StudySchedule | null =>
  plan.weekdays.length === 0 ? null : { daily_minutes: plan.dailyMinutes, weekdays: plan.weekdays }
