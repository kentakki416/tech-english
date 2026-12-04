import { isSamePlanPeriod, type Plan, resolvePlan, type ResolvedPlan, type UserSubscription } from "@repo/domain"

export type UserPlanChangeDecision = {
  /**
   * user_plan_changes に足す行。null なら足さない
   */
  history: { endsAt: Date | null, fromPlan: Plan, toPlan: Plan } | null
  subscription: "delete" | "keep" | "upsert"
}

/**
 * user:set-plan で、今の行（current）を to にするために何をするか。
 * 変える前のプランは行で決まるもの（全員 Pro の期間は api の env にしかないので含めない）で、プランも期限も変わらなければ履歴を足さない。
 * Free にするときは、今のプランに効いていない行（期限切れ・まだ始まっていない）も消す。始まっていない行を残すと、始まる時刻に Pro になるため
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
  if (to.plan === "free") return { history, subscription: current === null ? "keep" : "delete" }
  return { history, subscription: history === null ? "keep" : "upsert" }
}
