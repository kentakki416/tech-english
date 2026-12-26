import type { WEEKLY_MISSION_KINDS } from "../const/weekly-mission"

export type WeeklyMissionKind = (typeof WEEKLY_MISSION_KINDS)[number]

/**
 * 課題の種類ごとの数（課題の数・その週に数えた活動の数）。grammar の課題の数が 0 なら文法の課題は無い
 */
export type WeeklyMissionCounts = Record<WeeklyMissionKind, number>

/**
 * ユーザーの 1 週のミッション。課題の数（targets）はその週に初めて数える活動をしたときの予定で決まる。
 * weekStart は週の月曜（`YYYY-MM-DD`）。達成した週だけ completedAt・completedActivityKey（達成させた活動）があり、rescueEarned は達成で救済が増えたか
 */
export type WeeklyMission = {
  id: number
  completedActivityKey: string | null
  completedAt: Date | null
  rescueEarned: boolean
  targets: WeeklyMissionCounts
  userId: number
  weekStart: string
  createdAt: Date
  updatedAt: Date
}

/**
 * 課題 1 つの進み。progress は課題の数（target）で止める
 */
export type WeeklyMissionItem = {
  kind: WeeklyMissionKind
  progress: number
  target: number
}
