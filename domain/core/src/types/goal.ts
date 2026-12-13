import type { GOAL_METRICS } from "../const/goal"

import type { StudySchedule } from "./study-schedule"

export type GoalMetric = (typeof GOAL_METRICS)[number]

/**
 * ユーザーの目標（1 ユーザー 1 行）。日付は `YYYY-MM-DD` の文字列で持つ
 */
export type UserGoal = {
  id: number
  goalText: string | null
  /**
   * 週の目標はここから出す（calculateWeeklyStudyMinutes）。決めていなければ null
   */
  studySchedule: StudySchedule | null
  /**
   * 予定を最後に変えた日時。予定が同じまま目標の文や目標日だけを保存しても変わらない
   */
  studyScheduleUpdatedAt: Date
  targetDate: string | null
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 学習カレンダーの色の段階（0 = 学習なし 〜 4）
 */
export type CalendarLevel = 0 | 1 | 2 | 3 | 4

/**
 * 連続学習日数（現在 / 最長）
 */
export type StreakSummary = { current: number, longest: number }

/**
 * 週の範囲（月曜〜日曜。`YYYY-MM-DD`）
 */
export type WeekRange = { end: string, start: string }
