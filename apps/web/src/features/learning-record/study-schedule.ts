import { DEFAULT_STUDY_DAILY_MINUTES, type GetUserGoalResponse, STUDY_WEEKDAYS } from "@repo/api-schema"

type Goal = GetUserGoalResponse["goal"]

type StudySchedule = NonNullable<NonNullable<Goal>["study_schedule"]>

export type StudyWeekday = StudySchedule["weekdays"][number]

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
 * フォームから読んだ予定（api に送る形。値は未検証）
 */
export type StudyScheduleFormValues = { daily_minutes: number, weekdays: string[] }

/**
 * 学ぶ曜日のチェックボックスの name（選んだ曜日の数だけ値が送られる）
 */
export const STUDY_WEEKDAY_FIELD_NAME = "study_weekday"

/**
 * 1 日の分数のラジオボタンの name
 */
export const DAILY_MINUTES_FIELD_NAME = "daily_minutes"

/**
 * 曜日の 1 字の名前
 */
export const STUDY_WEEKDAY_LABELS: Record<StudyWeekday, string> = {
  fri: "金",
  mon: "月",
  sat: "土",
  sun: "日",
  thu: "木",
  tue: "火",
  wed: "水",
}

/**
 * 1 日の分数の選択肢に添える、学び方の強さの言葉
 */
export const STUDY_DAILY_MINUTES_LABELS: Record<StudyDailyMinutes, string> = {
  5: "気軽に",
  10: "ふつう",
  15: "しっかり",
  30: "じっくり",
}

/**
 * 既定の予定（毎日、既定の 1 日の分数）
 */
export const DEFAULT_STUDY_SCHEDULE_PLAN: StudySchedulePlan = {
  dailyMinutes: DEFAULT_STUDY_DAILY_MINUTES,
  weekdays: [...STUDY_WEEKDAYS],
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
 * weekday の選択を切り替えた後の曜日を、月曜からの順で返す
 */
export const toggleStudyWeekday = (weekdays: readonly StudyWeekday[], weekday: StudyWeekday): StudyWeekday[] => {
  const isSelected = weekdays.includes(weekday)
  return STUDY_WEEKDAYS.filter((day) => (day === weekday ? !isSelected : weekdays.includes(day)))
}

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
 * フォームの曜日と 1 日の分数を、api に送る予定の形にする。曜日を 1 つも選んでいなければ null（予定なし）。値は api のスキーマで検証する
 */
export const readStudyScheduleFromFormData = (formData: FormData): StudyScheduleFormValues | null => {
  const weekdays = formData.getAll(STUDY_WEEKDAY_FIELD_NAME).filter((value): value is string => typeof value === "string")
  if (weekdays.length === 0) return null
  return { daily_minutes: Number(formData.get(DAILY_MINUTES_FIELD_NAME)), weekdays }
}
