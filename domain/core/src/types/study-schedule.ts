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

/**
 * 今の予定と、それを最後に保存した日（ユーザーのタイムゾーンでの `YYYY-MM-DD`）。予定の履歴は持たない
 */
export type SavedStudySchedule = {
  savedDate: string
  schedule: StudySchedule
}

/**
 * 予定に対する 1 日の学習
 */
export type StudyPlanDay = {
  date: string
  hasStudied: boolean
  isPlanned: boolean
  /**
   * 予定した日に 1 日の分数に届いたか。予定していない日は false
   */
  isReached: boolean
  /**
   * 学習秒数 ÷ 60 の切り捨て
   */
  studyMinutes: number
}
