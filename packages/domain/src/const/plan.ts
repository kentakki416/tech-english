/**
 * 後ろほど上位のプラン（isPlanAtLeast がこの並びで比べる）
 */
export const PLANS = ["free", "pro"] as const

/**
 * - manual: 開発者がコマンドで付けた
 * - stripe: 決済（まだつないでいない）
 */
export const PLAN_SOURCES = ["manual", "stripe"] as const

/**
 * Free の上限（Pro は無制限）。値は仮で、決まったらここだけを変える（api の上限と web の表示はこの値から作る）
 */
export const PLAN_LIMITS = {
  dailyNewPassages: 2,
  vocabularyCards: 200,
  vocabularyDailyReviews: 20,
} as const
