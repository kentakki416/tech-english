/**
 * 後ろほど上位のプラン（並びがプランの上下を決める）
 */
export const PLANS = ["free", "pro"] as const

/**
 * - manual: 開発者がコマンドで付けた
 * - stripe: 決済（Stripe のサブスク）
 */
export const PLAN_SOURCES = ["manual", "stripe"] as const

/**
 * 購読の状態。Stripe のサブスクの status と同じ値で、手で付けた行は active
 */
export const SUBSCRIPTION_STATUSES = [
  "active",
  "canceled",
  "incomplete",
  "incomplete_expired",
  "past_due",
  "paused",
  "trialing",
  "unpaid",
] as const

/**
 * 支払いの続いている（または払い直しを待っている）購読の状態
 */
export const ONGOING_SUBSCRIPTION_STATUSES = ["active", "past_due", "trialing"] as const

/**
 * 支払いの期間の単位（月額・年額）
 */
export const BILLING_INTERVALS = ["month", "year"] as const

/**
 * 支払いの期間ごとの料金（税込み・円）。Stripe の Price の金額と合わせる
 */
export const BILLING_PRICES_YEN = {
  month: 980,
  year: 7800,
} as const satisfies Record<(typeof BILLING_INTERVALS)[number], number>

/**
 * 決済に失敗した（past_due）購読でも Pro を続ける日数。失敗した請求の期間の始まりから数える
 */
export const PAYMENT_FAILURE_GRACE_DAYS = 7

/**
 * 全員 Pro の期間（公開記念）の終わりの知らせを出し始める、終わる時刻からさかのぼった日数
 */
export const PROMO_ENDING_NOTICE_DAYS = 14

/**
 * 更新する（解約を予約していない）active・trialing の決済の購読を、請求の期間の終わりの後も Pro にしておく日数。
 * 更新を知らせる webhook が遅れたり届かなかったりしても、払っている人をすぐ Free にしないため
 */
export const SUBSCRIPTION_RENEWAL_GRACE_DAYS = 1

/**
 * 決済の購読の無料体験の終わりの知らせを出し始める、体験の終わりからさかのぼった日数
 */
export const TRIAL_ENDING_NOTICE_DAYS = 3

/**
 * 年額の無料体験の日数。体験は 1 人 1 回
 */
export const YEARLY_TRIAL_DAYS = 7

/**
 * 申し込みの Checkout Session を開いておける分数。Stripe が受けるのは 30 分から 24 時間で、時計のずれで 30 分を割らないよう余裕を持たせる
 */
export const CHECKOUT_SESSION_LIFETIME_MINUTES = 60

/**
 * 申し込み（Checkout）を始められないときの理由の code。値は API の応答に出るので変えない
 */
export const CHECKOUT_BLOCK_ERROR_CODES = {
  /**
   * 決済をつないでいない（Stripe の env が無い）環境
   */
  billingUnavailable: "billing_unavailable",
  /**
   * 手で付けた Pro（期限なしを含む）の期間の中
   */
  manualPro: "manual_pro",
  /**
   * 全員 Pro の期間（公開記念）の中
   */
  promoPeriod: "promo_period",
  /**
   * 支払いの続いている購読がもうある
   */
  subscriptionOngoing: "subscription_ongoing",
} as const

/**
 * Free の上限（Pro は無制限）
 */
export const PLAN_LIMITS = {
  /**
   * users.timezone での今日に始めた新しい問題（今日より前に挑戦の無い問題）の数。前に挑戦した問題の解き直しと、挑戦中の再開は数えない
   */
  dailyNewPassages: 2,
  /**
   * 単語帳のカード（vocabulary_cards の行）のうち、覚えた単語（段階が VOCABULARY_MASTERED_STAGE）を除いた数。カードは新しい単語に初めて答えたときにできる。
   * 覚えた単語を数えないので、カードが上限に達しても、覚えた分だけ新しい単語をまたカードにできる
   */
  vocabularyCards: 200,
  /**
   * users.timezone での今日に答えた復習（作ってあるカードへの答え）の数。新しい単語への初めての答えは、1 日の新しい単語の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）で数えるので数えない
   */
  vocabularyDailyReviews: 20,
} as const

/**
 * Free の上限・鍵に当たったときの理由の code。キーは当たった上限の PLAN_LIMITS のキーか、鍵のかかった機能。値は API の応答に出るので変えない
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
