import {
  type BillingInterval,
  type CheckoutBlockReason,
  type DailyNewPassageUsage,
  type Entitlements,
  findActivePromoEndsAt,
  findCheckoutBlockReason,
  getEntitlements,
  isPromoOnlyPro,
  isYearlyTrialAvailable,
  listLockedGrammarChapterKeys,
  type Plan,
  PLAN_LIMIT_ERROR_CODES,
  PLANS,
  type ResolvedPlan,
  resolvePlan,
  shouldShowPromoEndingNotice,
  shouldShowTrialEndingNotice,
  type User,
  type UserSubscription,
} from "@repo/domain"
import { err, forbiddenError, ok, Result, unauthorizedError } from "@repo/errors"
import type { EventTracker } from "@repo/events"

import type {
  GrammarContentRepository,
  ReadingAttemptRepository,
  ReadOptions,
  StripeCustomerRepository,
  TransactionContext,
  UserRepository,
  UserSubscriptionRepository,
} from "../repository"

export type UserPlanView = ResolvedPlan & {
  checkout: {
    blockReason: CheckoutBlockReason | null
    isYearlyTrialAvailable: boolean
    /**
     * 全員 Pro の期間の中ならその終わり。期間の外は null
     */
    promoEndsAt: Date | null
  }
  entitlements: Entitlements
  isPromoOnlyPro: boolean
  plans: { entitlements: Entitlements, plan: Plan }[]
  shouldShowPromoEndingNotice: boolean
  shouldShowTrialEndingNotice: boolean
  /**
   * 決済（Stripe）の購読。無ければ null
   */
  subscription: BillingSubscriptionView | null
  usage: {
    dailyNewPassages: { limit: number | null, used: number }
  }
}

/**
 * 決済（Stripe）の購読のうち、画面に出す項目
 */
export type BillingSubscriptionView = Pick<UserSubscription, "cancelAtPeriodEnd" | "status" | "trialEndsAt"> & { billingInterval: BillingInterval, endsAt: Date }

/**
 * 購読の行が決済（Stripe）の購読なら、画面に出す項目（状態・月額か年額か・今の請求の期間の終わり・体験の終わり・解約の予約）を返す。
 * 行が無い・手で付けた行・期間の終わりか支払いの期間の単位が無い行は null
 */
export const convertToBillingSubscriptionView = (subscription: UserSubscription | null): BillingSubscriptionView | null =>
  subscription !== null && subscription.source === "stripe" && subscription.endsAt !== null && subscription.billingInterval !== null
    ? {
      billingInterval: subscription.billingInterval,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      endsAt: subscription.endsAt,
      status: subscription.status,
      trialEndsAt: subscription.trialEndsAt,
    }
    : null

/**
 * ユーザーの今のプランと終わる日時・できること・今日（ユーザーのタイムゾーン）新しく始めた問題の数と 1 日の上限・すべてのプラン（PLANS の順）のできること・決済の購読・申し込みの可否と全員 Pro の期間・
 * 全員 Pro の期間の終わりの知らせと無料体験の終わりの知らせを出すかを返す。
 * プランは契約と全員 Pro の期間の終わり（promoProUntil）から決め、申し込みを始められない理由には決済をつないでいない（isBillingEnabled が false）ことも含み、ユーザーが居なければ 401
 */
export const getUserPlan = async (
  userId: number,
  repo: {
    readingAttemptRepository: ReadingAttemptRepository
    stripeCustomerRepository: StripeCustomerRepository
    userRepository: UserRepository
    userSubscriptionRepository: UserSubscriptionRepository
  },
  deps: { isBillingEnabled: boolean, now: Date, promoProUntil: Date | null },
): Promise<Result<UserPlanView>> => {
  // 「今日」を決めるのにタイムゾーンが要るので、先にユーザーを読む
  const user = await repo.userRepository.findById(userId)
  if (!user) return err(unauthorizedError("User not found"))

  const [subscription, newPassageCountStartedToday, stripeCustomer] = await Promise.all([
    repo.userSubscriptionRepository.findByUserId(userId),
    repo.readingAttemptRepository.countNewPassagesStartedOn(userId, { now: deps.now, timeZone: user.timezone }),
    repo.stripeCustomerRepository.findByUserId(userId),
  ])

  const resolvedPlan = resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription })
  const entitlements = getEntitlements(resolvedPlan.plan)
  return ok({
    checkout: {
      blockReason: findCheckoutBlockReason({ isBillingEnabled: deps.isBillingEnabled, now: deps.now, promoProUntil: deps.promoProUntil, subscription }),
      isYearlyTrialAvailable: isYearlyTrialAvailable(stripeCustomer?.trialUsedAt ?? null),
      promoEndsAt: findActivePromoEndsAt({ now: deps.now, promoProUntil: deps.promoProUntil }),
    },
    endsAt: resolvedPlan.endsAt,
    entitlements,
    isPromoOnlyPro: isPromoOnlyPro({ now: deps.now, promoProUntil: deps.promoProUntil, subscription }),
    plan: resolvedPlan.plan,
    plans: PLANS.map(plan => ({ entitlements: getEntitlements(plan), plan })),
    shouldShowPromoEndingNotice: shouldShowPromoEndingNotice({ now: deps.now, promoProUntil: deps.promoProUntil, subscription }),
    shouldShowTrialEndingNotice: shouldShowTrialEndingNotice({ now: deps.now, subscription }),
    subscription: convertToBillingSubscriptionView(subscription),
    usage: { dailyNewPassages: { limit: entitlements.dailyNewPassageLimit, used: newPassageCountStartedToday } },
  })
}

/**
 * ユーザー（user）が問題（passageId）を今日（user.timezone）新しく始めるときの、プランの 1 日の新しい問題の上限・今日始めた新しい問題の数・その問題に前の挑戦があるかを読む。
 * options は挑戦の読み取りにだけ使う
 */
export const findDailyNewPassageUsage = async (
  input: { now: Date; passageId: number; user: Pick<User, "id" | "timezone"> },
  repo: { readingAttemptRepository: ReadingAttemptRepository; userSubscriptionRepository: UserSubscriptionRepository },
  deps: { promoProUntil: Date | null },
  options?: ReadOptions,
): Promise<DailyNewPassageUsage> => {
  const [plan, hasAttemptedPassage, usedCount] = await Promise.all([
    findCurrentPlan(
      { userId: input.user.id },
      { userSubscriptionRepository: repo.userSubscriptionRepository },
      { now: input.now, promoProUntil: deps.promoProUntil },
    ),
    repo.readingAttemptRepository.hasAttempted(input.user.id, input.passageId, options),
    repo.readingAttemptRepository.countNewPassagesStartedOn(input.user.id, { now: input.now, timeZone: input.user.timezone }, options),
  ])
  const { dailyNewPassageLimit } = getEntitlements(plan)
  return { hasAttemptedPassage, limit: dailyNewPassageLimit, usedCount }
}

/**
 * ユーザーの今のプランを、契約と全員 Pro の期間の終わり（promoProUntil。無ければ null）から決めて返す。tx を渡すと契約をそのトランザクションで読む
 */
export const findCurrentPlan = async (
  input: { tx?: TransactionContext; userId: number },
  repo: { userSubscriptionRepository: UserSubscriptionRepository },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Plan> => {
  const subscription = input.tx
    ? await repo.userSubscriptionRepository.findByUserId(input.userId, { tx: input.tx })
    : await repo.userSubscriptionRepository.findByUserId(input.userId)
  return resolvePlan({ now: deps.now, promoProUntil: deps.promoProUntil, subscription }).plan
}

/**
 * ユーザーの今のプランでは確認問題と章末テストに鍵がかかる章のキーを、文法の目次の順に返す。プランは findCurrentPlan と同じに決める
 */
export const findLockedGrammarChapterKeys = async (
  input: { tx?: TransactionContext; userId: number },
  repo: { grammarContentRepository: GrammarContentRepository; userSubscriptionRepository: UserSubscriptionRepository },
  deps: { now: Date; promoProUntil: Date | null },
): Promise<Set<string>> => {
  const [catalog, plan] = await Promise.all([
    repo.grammarContentRepository.getCatalog(),
    findCurrentPlan(input, { userSubscriptionRepository: repo.userSubscriptionRepository }, deps),
  ])
  return listLockedGrammarChapterKeys(catalog, plan)
}

/**
 * 鍵のかかった章（chapterKey）の確認問題・章末テストを解こうとしたことを plan_limit_reached で送り、403（details[0].code が grammar_chapter_locked）を返す
 */
export const rejectLockedGrammarChapter = (
  input: { chapterKey: string; userId: number },
  deps: { eventTracker: EventTracker },
): Result<never> => {
  const code = PLAN_LIMIT_ERROR_CODES.grammarChapter
  deps.eventTracker.track({
    name: "plan_limit_reached",
    properties: { chapter_key: input.chapterKey, limit: code },
    source: "api",
    userId: input.userId,
  })
  return err(forbiddenError("Grammar chapter is locked", [{
    code,
    message: "The exercises and the test of this chapter are not available on the current plan",
    meta: { chapter_key: input.chapterKey },
    path: [],
  }]))
}
