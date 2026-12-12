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
  /**
   * 単語帳のカード（vocabulary_cards の行。覚えた単語も含む）の数。カードは新しい単語に初めて答えたときにできる
   */
  vocabularyCards: 200,
  /**
   * users.timezone での今日に答えた復習（作ってあるカードへの答え）の数。新しい単語への初めての答えは、1 日の新しい単語の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）で数えるので数えない
   */
  vocabularyDailyReviews: 20,
} as const

/**
 * Free の上限・鍵で 403 にしたときの理由（エラーの details の code）。キーは当たった上限の PLAN_LIMITS のキーか、鍵のかかった機能
 */
export const PLAN_LIMIT_ERROR_CODES = {
  dailyNewPassages: "daily_new_passage_limit",
  /**
   * 章が求めるプラン（requiredPlan）に届かない章の、確認問題と章末テスト（解説は読める）
   */
  grammarChapter: "grammar_chapter_locked",
  vocabularyCards: "vocabulary_card_limit",
  vocabularyDailyReviews: "vocabulary_daily_review_limit",
} as const
