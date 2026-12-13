/**
 * 学ぶ曜日。週の範囲（WeekRange）と同じく月曜から並べる
 */
export const STUDY_WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const

/**
 * 1 日の目安の分数の選択肢
 */
export const STUDY_DAILY_MINUTES = [5, 10, 15, 30] as const

/**
 * 既定の予定（毎日学ぶ）の 1 日の分数
 */
export const DEFAULT_STUDY_DAILY_MINUTES = 10
