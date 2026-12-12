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
  /**
   * users.timezone での今日に始めた新しい問題（今日より前に挑戦の無い問題）の数。前に挑戦した問題の解き直しと、挑戦中の再開は数えない
   */
  dailyNewPassages: 2,
  vocabularyCards: 200,
  vocabularyDailyReviews: 20,
} as const

/**
 * Free の上限で 403 にしたときの理由（エラーの details の code）
 * - daily_new_passage_limit: 今日の新しい問題の数が上限（PLAN_LIMITS.dailyNewPassages）に達した
 */
export const PLAN_LIMIT_ERROR_CODES = ["daily_new_passage_limit"] as const
