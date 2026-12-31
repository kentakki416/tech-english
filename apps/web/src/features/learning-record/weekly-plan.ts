import { type GetUserStatsResponse, STUDY_WEEKDAYS } from "@repo/api-schema"

import { formatDayLabel } from "@/libs/format"

import { STUDY_WEEKDAY_LABELS } from "./study-schedule"

export type WeeklyPlan = NonNullable<GetUserStatsResponse["weekly_plan"]>

export type WeeklyPlanDay = WeeklyPlan["days"][number]

/**
 * 棒の高さの基準を、1 日の分数の何倍までにするか
 */
const SCALE_MAX_RATIO = 2

/**
 * 今週の予定と実績の index 番目（月曜が 0）の日の曜日の 1 字の名前を返す
 */
export const getWeeklyPlanDayLabel = (index: number): string => STUDY_WEEKDAY_LABELS[STUDY_WEEKDAYS[index]]

/**
 * 今週の予定と実績の 1 日の、予定と学習の文（`予定した日。12 分学習（目安 30 分）`）を返す
 */
const describePlanAndStudy = (day: WeeklyPlanDay, dailyMinutes: number, today: string): string => {
  if (!day.is_planned) return day.has_studied ? `お休みの日。${day.study_minutes} 分学習` : "お休みの日"
  if (day.is_reached) return `予定した日。${day.study_minutes} 分学習し、目安の ${dailyMinutes} 分に届きました`
  if (day.has_studied) return `予定した日。${day.study_minutes} 分学習（目安 ${dailyMinutes} 分）`
  if (day.date > today) return `予定した日（目安 ${dailyMinutes} 分）`
  if (day.date === today) return `予定した日。まだ学習していません（目安 ${dailyMinutes} 分）`
  return `予定した日。学習なし（目安 ${dailyMinutes} 分）`
}

/**
 * 今週の予定と実績の 1 日を、読み上げとツールチップの文（`12月7日（月）、今日。予定した日。12 分学習（目安 30 分）`）にする
 */
export const describeWeeklyPlanDay = (day: WeeklyPlanDay, { dailyMinutes, today }: { dailyMinutes: number, today: string }): string => {
  const dayLabel = day.date === today ? `${formatDayLabel(day.date)}、今日` : formatDayLabel(day.date)
  return `${dayLabel}。${describePlanAndStudy(day, dailyMinutes, today)}`
}

/**
 * 今週の予定と実績から今日の 1 日を返す。無ければ null
 */
export const findTodayPlanDay = (plan: WeeklyPlan, today: string): WeeklyPlanDay | null =>
  plan.days.find(day => day.date === today) ?? null

/**
 * 予定を決めるカードの行き先を返す。目標がまだ無い人（初回の設定を閉じた人）は初回の設定、目標がある人は設定の画面
 */
export const resolveStudyPlanSetupHref = (goal: GetUserStatsResponse["goal"]): string => (goal === null ? "/welcome" : "/settings")

/**
 * 今週の棒の高さの基準（分）を返す。1 日の分数を下限に、学んだ一番長い日に合わせて伸ばし、1 日の分数の SCALE_MAX_RATIO 倍で止める
 */
export const resolveWeeklyPlanScaleMinutes = (plan: WeeklyPlan): number => {
  const longestMinutes = Math.max(...plan.days.map(day => day.study_minutes))
  // 長く学んだ日に合わせきると予定の枠が潰れて見分けにくいので、枠が棒の欄の 1 / SCALE_MAX_RATIO より低くならないようにする。超えた分は棒の上の数字で分かる
  return Math.max(plan.daily_minutes, Math.min(longestMinutes, plan.daily_minutes * SCALE_MAX_RATIO))
}
