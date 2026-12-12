import type { STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "../const/study-schedule"

import type { GoalMetric } from "./goal"

export type StudyWeekday = (typeof STUDY_WEEKDAYS)[number]

export type StudyDailyMinutes = (typeof STUDY_DAILY_MINUTES)[number]

/**
 * 学習の予定（学ぶ曜日と 1 日の目安の分数）
 */
export type StudySchedule = {
  dailyMinutes: StudyDailyMinutes
  /**
   * 1 つ以上。月曜からの順で、重複しない
   */
  weekdays: StudyWeekday[]
}

/**
 * 予定に置き換える前の週の目標（指標と値）
 */
export type WeeklyGoal = {
  metric: GoalMetric
  /**
   * 1 以上。passages は問題数、minutes は分
   */
  target: number
}
