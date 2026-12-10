/**
 * 後ろほど上位のプラン（並びがプランの上下を決める）
 */
export const PLANS = ["free", "pro"] as const

/**
 * - manual: 開発者がコマンドで付けた
 * - stripe: 決済（まだつないでいない）
 */
export const PLAN_SOURCES = ["manual", "stripe"] as const

/**
 * Free の上限（Pro は無制限）
 */
export const PLAN_LIMITS = {
  dailyNewPassages: 2,
  vocabularyCards: 200,
  vocabularyDailyReviews: 20,
} as const
