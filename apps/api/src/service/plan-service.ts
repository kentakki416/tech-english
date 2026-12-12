import { type DailyNewPassageUsage, type Entitlements, getEntitlements, type Plan, PLANS, type ResolvedPlan, resolvePlan, type User } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import type { ReadingAttemptRepository, ReadOptions, UserRepository, UserSubscriptionRepository } from "../repository"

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

/**
 * ユーザー（user）が問題（passageId）を今日（user.timezone）新しく始めるときの、プランの 1 日の新しい問題の上限・今日始めた新しい問題の数・その問題に前の挑戦があるかを読む。
 * プランは契約と、全員 Pro の期間の終わり（promoProUntil。無ければ null）から決める。挑戦は options のとおりに読む
 */
export const findDailyNewPassageUsage = async (
  input: { now: Date; passageId: number; user: Pick<User, "id" | "timezone"> },
  repo: Omit<PlanRepo, "userRepository">,
  deps: { promoProUntil: Date | null },
  options?: ReadOptions,
): Promise<DailyNewPassageUsage> => {
  const [subscription, hasAttemptedPassage, usedCount] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(input.user.id),
    repo.readingAttemptRepository.hasAttempted(input.user.id, input.passageId, options),
    repo.readingAttemptRepository.countNewPassagesStartedOn(input.user.id, { now: input.now, timeZone: input.user.timezone }, options),
  ])
  const { dailyNewPassageLimit } = getEntitlements(resolvePlan({ now: input.now, promoProUntil: deps.promoProUntil, subscription }).plan)
  return { hasAttemptedPassage, limit: dailyNewPassageLimit, usedCount }
}
