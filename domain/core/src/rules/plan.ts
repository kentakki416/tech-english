import { PLAN_LIMITS, PLANS } from "../const/plan"
import type { DailyNewPassageUsage, Entitlements, Plan, ResolvedPlan, UserSubscription } from "../types/plan"

const FREE_ENTITLEMENTS: Entitlements = {
  canChangePlaybackRate: false,
  canFollowHighlight: false,
  canPlayByParagraph: false,
  canPracticeAllGrammarChapters: false,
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
  canPracticeAllGrammarChapters: true,
  canSeeDetailedAnalytics: true,
  dailyNewPassageLimit: null,
  shouldShowAds: false,
  vocabularyCardLimit: null,
  vocabularyDailyReviewLimit: null,
}

/**
 * 文字列がプラン（PLANS）のどれかかを判定し、Plan に絞り込む
 */
export const isPlan = (value: string): value is Plan => (PLANS as readonly string[]).includes(value)

/**
 * plan が required 以上のプラン（PLANS の順で同じか後ろ）かを判定する
 */
export const isPlanAtLeast = (plan: Plan, required: Plan): boolean => PLANS.indexOf(plan) >= PLANS.indexOf(required)

/**
 * 購読の期間に now が入っているかを判定する。startsAt 以降で、endsAt が無いか endsAt より前なら true
 */
const isPeriodActive = (period: { endsAt: Date | null, startsAt: Date }, now: Date): boolean =>
  period.startsAt <= now && (period.endsAt === null || now < period.endsAt)

/**
 * 利用者の今のプランとその期限を決める。購読の行と全員 Pro の期間（promoProUntil の直前まで）のどちらかで Pro なら Pro、どちらでもなければ期限なしの free。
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
 * 2 つの決めたプランが、同じプランで同じ期限かを判定する。期限は時刻で比べる（別の Date でも同じ時刻なら同じ）
 */
export const isSamePlanPeriod = (a: ResolvedPlan, b: ResolvedPlan): boolean =>
  a.plan === b.plan && (a.endsAt === null || b.endsAt === null ? a.endsAt === b.endsAt : a.endsAt.getTime() === b.endsAt.getTime())

/**
 * プランで使える機能と上限（Entitlements）を返す。pro なら Pro の、それ以外は無料の機能と上限を返す
 */
export const getEntitlements = (plan: Plan): Entitlements =>
  /**
   * 呼び出し側が書き換えても定数に響かないよう、毎回写しを返す
   */
  ({ ...(plan === "pro" ? PRO_ENTITLEMENTS : FREE_ENTITLEMENTS) })

/**
 * 問題を新しく始めると、1 日の新しい問題の上限に当たるかを判定する。上限が無い（Pro）か、その問題に前の挑戦があれば（解き直し）当たらない。
 * 当たるときは、上限を number に絞った usage として扱える
 */
export const isDailyNewPassageLimitReached = (usage: DailyNewPassageUsage): usage is DailyNewPassageUsage & { limit: number } =>
  !usage.hasAttemptedPassage && usage.limit !== null && usage.usedCount >= usage.limit

/**
 * 今日まだ始められる新しい問題の数を返す。同時に始められて上限を超えていても 0 にする
 */
export const calculateRemainingDailyNewPassages = ({ limit, usedCount }: { limit: number; usedCount: number }): number =>
  Math.max(0, limit - usedCount)
