import type { BILLING_INTERVALS, CHECKOUT_BLOCK_ERROR_CODES, PLAN_LIMIT_ERROR_CODES, PLAN_SOURCES, PLANS, SUBSCRIPTION_STATUSES } from "../const/plan"

export type BillingInterval = (typeof BILLING_INTERVALS)[number]

export type CheckoutBlockReason = keyof typeof CHECKOUT_BLOCK_ERROR_CODES

export type Plan = (typeof PLANS)[number]

export type PlanLimitErrorCode = (typeof PLAN_LIMIT_ERROR_CODES)[keyof typeof PLAN_LIMIT_ERROR_CODES]

export type PlanSource = (typeof PLAN_SOURCES)[number]

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export type UserSubscription = {
  id: number
  /**
   * 決済の購読の支払いの期間の単位（月額・年額）。手で付けた行は null
   */
  billingInterval: BillingInterval | null
  /**
   * 解約を予約したか（今の期間の終わりで止まる）
   */
  cancelAtPeriodEnd: boolean
  /**
   * null は期限なし。この時刻ちょうどから Free。Stripe の購読では今の請求の期間の終わり
   */
  endsAt: Date | null
  note: string | null
  plan: Plan
  source: PlanSource
  /**
   * Stripe の購読では今の請求の期間の始まり
   */
  startsAt: Date
  status: SubscriptionStatus
  /**
   * 手で付けた行は null
   */
  stripeSubscriptionId: string | null
  /**
   * 体験の無い購読は null
   */
  trialEndsAt: Date | null
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * プランの変更の履歴の 1 行（user_plan_changes テーブル）。reason は手のときはメモ、Stripe のときはイベントの種類
 */
export type UserPlanChange = {
  id: number
  changedAt: Date
  endsAt: Date | null
  fromPlan: Plan
  reason: string | null
  source: PlanSource
  toPlan: Plan
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * ユーザーの Stripe の顧客（stripe_customers テーブルの 1 行）
 */
export type StripeCustomer = {
  id: number
  stripeCustomerId: string
  trialUsedAt: Date | null
  userId: number
  createdAt: Date
  updatedAt: Date
}

/**
 * 問題を新しく始めるときの、1 日の新しい問題の上限（null は上限なし）・今日始めた新しい問題の数（数え方は PLAN_LIMITS.dailyNewPassages）・その問題に前の挑戦があるか
 */
export type DailyNewPassageUsage = {
  hasAttemptedPassage: boolean
  limit: number | null
  usedCount: number
}

/**
 * 単語帳の Free の上限で数える、使った数。cardCount はカードの数、reviewedTodayCount は今日答えた復習の数（数え方は PLAN_LIMITS の vocabularyCards・vocabularyDailyReviews）
 */
export type VocabularyUsage = {
  cardCount: number
  reviewedTodayCount: number
}

/**
 * 単語帳の答えで当たった Free の上限。key は当たった上限の PLAN_LIMITS のキー、limit はその上限、used は使った数
 */
export type ReachedVocabularyLimit = {
  key: "vocabularyCards" | "vocabularyDailyReviews"
  limit: number
  used: number
}

export type ResolvedPlan = {
  endsAt: Date | null
  plan: Plan
}

export type Entitlements = {
  canChangePlaybackRate: boolean
  canFollowHighlight: boolean
  canPlayByParagraph: boolean
  /**
   * 文法のすべての章の確認問題と章末テストを解けるか。false なら章の requiredPlan が free の章だけ（どの章の解説も読める）
   */
  canPracticeAllGrammarChapters: boolean
  canSeeDetailedAnalytics: boolean
  dailyNewPassageLimit: number | null
  shouldShowAds: boolean
  vocabularyCardLimit: number | null
  vocabularyDailyReviewLimit: number | null
}
