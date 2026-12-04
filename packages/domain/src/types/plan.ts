import type { PLAN_SOURCES, PLANS } from "../const/plan"

export type Plan = (typeof PLANS)[number]

export type PlanSource = (typeof PLAN_SOURCES)[number]

export type UserSubscription = {
  id: number
  /**
   * null は期限なし。この時刻ちょうどから Free
   */
  endsAt: Date | null
  note: string | null
  plan: Plan
  source: PlanSource
  startsAt: Date
  userId: number
  createdAt: Date
  updatedAt: Date
}

export type ResolvedPlan = {
  endsAt: Date | null
  plan: Plan
}

export type Entitlements = {
  canChangePlaybackRate: boolean
  canFollowHighlight: boolean
  canPlayByParagraph: boolean
  canSeeDetailedAnalytics: boolean
  dailyNewPassageLimit: number | null
  shouldShowAds: boolean
  vocabularyCardLimit: number | null
  vocabularyDailyReviewLimit: number | null
}
