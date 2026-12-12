import { type Entitlements, getEntitlements, type Plan, PLANS, type ResolvedPlan, resolvePlan } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import type { ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../repository"

export type UserPlanView = ResolvedPlan & {
  entitlements: Entitlements
  plans: { entitlements: Entitlements, plan: Plan }[]
  usage: {
    dailyNewPassages: { limit: number | null, used: number }
  }
}

type PlanRepo = {
  readingAttemptRepository: ReadingAttemptRepository
  userRepository: UserRepository
  userSubscriptionRepository: UserSubscriptionRepository
}

/**
 * ユーザーの今のプランと終わる日時、プランでできること、今日（ユーザーのタイムゾーン）新しく始めた問題の数と 1 日の上限、すべてのプラン（PLANS の順）のできることを返す。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める。ユーザーが居なければ 401
 */
export const getUserPlan = async (
  userId: number,
  repo: PlanRepo,
  deps: { now: Date, promoProUntil: Date | null },
): Promise<Result<UserPlanView>> => {
  /**
   * 「今日」を決めるのにタイムゾーンが要るので、先にユーザーを読む
   */
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const [subscription, newPassageCountStartedToday] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.readingAttemptRepository.countNewPassagesStartedOn(userId, { now: deps.now, timeZone: user.timezone }),
  ])

  const resolvedPlan = resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  const entitlements = getEntitlements(resolvedPlan.plan)
  return ok({
    endsAt: resolvedPlan.endsAt,
    entitlements,
    plan: resolvedPlan.plan,
    plans: PLANS.map(plan => ({ entitlements: getEntitlements(plan), plan })),
    usage: { dailyNewPassages: { limit: entitlements.dailyNewPassageLimit, used: newPassageCountStartedToday } },
  })
}
