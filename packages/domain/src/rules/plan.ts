import { PLAN_LIMITS, PLANS } from "../const/plan"
import type { Entitlements, Plan, ResolvedPlan, UserSubscription } from "../types/plan"

const FREE_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: false,
  canFollowHighlight: false,
  canPlayByParagraph: false,
  canSeeDetailedAnalytics: false,
  dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
  shouldShowAds: true,
  vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
  vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
}

const PRO_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: true,
  canFollowHighlight: true,
  canPlayByParagraph: true,
  canSeeDetailedAnalytics: true,
  dailyNewPassageLimit: null,
  shouldShowAds: false,
  vocabularyCardLimit: null,
  vocabularyDailyReviewLimit: null,
}

export const isPlan = (value: string): value is Plan => (PLANS as readonly string[]).includes(value)

export const isPlanAtLeast = (plan: Plan, required: Plan): boolean => PLANS.indexOf(plan) >= PLANS.indexOf(required)

const isPeriodActive = (period: { endsAt: Date | null, startsAt: Date }, now: Date): boolean =>
  period.startsAt <= now && (period.endsAt === null || now < period.endsAt)

/**
 * 行と全員 Pro の期間（promoProUntil の直前まで）のどちらかで Pro なら Pro。
 * 両方で Pro なら、期限の遅い方（どちらかが期限なしなら期限なし）を endsAt にする
 */
export const resolvePlan = ({
  now,
  promoProUntil,
  subscription,
}: {
  now: Date
  promoProUntil: Date | null
  subscription: UserSubscription | null
}): ResolvedPlan => {
  const proEnds: (Date | null)[] = []
  if (promoProUntil !== null && now < promoProUntil) proEnds.push(promoProUntil)
  if (subscription !== null && isPlanAtLeast(subscription.plan, "pro") && isPeriodActive(subscription, now)) {
    proEnds.push(subscription.endsAt)
  }

  if (proEnds.length === 0) return { endsAt: null, plan: "free" }
  if (proEnds.includes(null)) return { endsAt: null, plan: "pro" }
  const endTimes = proEnds.flatMap((endsAt) => (endsAt === null ? [] : [endsAt.getTime()]))
  return { endsAt: new Date(Math.max(...endTimes)), plan: "pro" }
}

/**
 * 期限は時刻で比べる（別の Date でも同じ時刻なら同じ）
 */
export const isSamePlanPeriod = (a: ResolvedPlan, b: ResolvedPlan): boolean =>
  a.plan === b.plan && (a.endsAt === null || b.endsAt === null ? a.endsAt === b.endsAt : a.endsAt.getTime() === b.endsAt.getTime())

/**
 * 呼び出し側が書き換えても定数に響かないよう、毎回写しを返す
 */
export const getEntitlements = (plan: Plan): Entitlements => ({ ...(plan === "pro" ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS) })
