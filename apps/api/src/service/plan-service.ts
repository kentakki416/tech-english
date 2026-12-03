import { type Entitlements, getEntitlements, type Plan, resolvePlan } from "@repo/domain"
import { err, ok, Result, unauthorizedError } from "@repo/errors"

import { formatDateInTimeZone } from "../lib/time-zone"
import type { ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../repository"

export type UserPlanView = {
  endsAt: Date | null
  entitlements: Entitlements
  plan: Plan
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
 * 今のプラン・できること・今日（ユーザーのタイムゾーン）始めた新しい問題の数。
 * promoProUntil は全員 Pro の期間の終わり（無ければ null）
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

  const today = formatDateInTimeZone(deps.now, user.timezone)
  const [subscription, usedToday] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.readingAttemptRepository.countNewPassagesStartedOn(userId, { date: today, timeZone: user.timezone }),
  ])

  const resolved = resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  const entitlements = getEntitlements(resolved.plan)
  return ok({
    endsAt: resolved.endsAt,
    entitlements,
    plan: resolved.plan,
    usage: { dailyNewPassages: { limit: entitlements.dailyNewPassageLimit, used: usedToday } },
  })
}
