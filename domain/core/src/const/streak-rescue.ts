export const STREAK_RESCUE_MAX = 2

export const STREAK_RESCUE_EARN_INTERVAL = 7

export const STREAK_MILESTONES = [7, 30, 100, 365] as const

/**
 * 救済が増えた理由。streak は連続 STREAK_RESCUE_EARN_INTERVAL 日ごと、weekly_mission は週のミッションの達成
 */
export const STREAK_RESCUE_REASONS = ["streak", "weekly_mission"] as const
