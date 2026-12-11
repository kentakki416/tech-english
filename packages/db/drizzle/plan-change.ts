import { isSamePlanPeriod, type Plan, resolvePlan, type ResolvedPlan, type UserSubscription } from "@repo/domain"

export type UserPlanChangeDecision = {
  /**
   * user_plan_changes に足す行。null なら足さない
   */
  history: { endsAt: Date | null, fromPlan: Plan, toPlan: Plan } | null
  subscription: "delete" | "keep" | "upsert"
}

/**
 * 利用者のプランを今の購読の行（current）から to に変えるために、購読の行をどうするか（消す・残す・書く）と、足す履歴を決める。
 * 変える前のプランは行で決まるもの（全員 Pro の期間は api の env にしかないので含めない）で、プランも期限も変わらなければ履歴を足さない。
 * Free にするときは、今のプランに効いていない行（期限切れ・まだ始まっていない）も消す
 */
export const decideUserPlanChange = ({
  current,
  now,
  to,
}: {
  current: UserSubscription | null
  now: Date
  to: ResolvedPlan
}): UserPlanChangeDecision => {
  const from = resolvePlan({ now, promoProUntil: null, subscription: current })
  const history = isSamePlanPeriod(from, to) ? null : { endsAt: to.endsAt, fromPlan: from.plan, toPlan: to.plan }
  /**
   * 始まっていない行を残すと、始まる時刻に Pro になるため、Free にするときは行があれば消す
   */
  if (to.plan === "free") return { history, subscription: current === null ? "keep" : "delete" }
  return { history, subscription: history === null ? "keep" : "upsert" }
}
