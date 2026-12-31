import { getEntitlements, PLAN_LIMITS } from "@repo/domain"

import { getUserPlan } from "../../../src/service/plan-service"

import {
  buildStripeCustomer,
  buildUserSubscription,
  createMockReadingAttemptRepository,
  createMockStripeCustomerRepository,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
  USER,
} from "./fixtures"

/**
 * 今のプランに依らず同じ、すべてのプランとできること
 */
const ALL_PLANS = [
  { entitlements: getEntitlements("free"), plan: "free" },
  { entitlements: getEntitlements("pro"), plan: "pro" },
]

/**
 * ReadingAttemptRepository・StripeCustomerRepository・UserRepository・UserSubscriptionRepository の mock を持つ repo を作る
 */
const setup = () => ({
  readingAttemptRepository: createMockReadingAttemptRepository(),
  stripeCustomerRepository: createMockStripeCustomerRepository(),
  userRepository: createMockUserRepository(),
  userSubscriptionRepository: createMockUserSubscriptionRepository(),
})

/**
 * 決済をつないだ環境で、全員 Pro の期間が無い deps
 */
const DEPS = { isBillingEnabled: true, now: FIXED_NOW, promoProUntil: null }

/**
 * 申し込みを始められ、年額の体験も使える状態
 */
const CHECKOUT_AVAILABLE = { blockReason: null, isYearlyTrialAvailable: true, promoEndsAt: null }

describe("getUserPlan", () => {
  describe("正常系", () => {
    it("行が無ければ Free で、今日の新しい問題の数を上限と一緒に返す", async () => {
      const repo = setup()
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(1)

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          checkout: CHECKOUT_AVAILABLE,
          endsAt: null,
          entitlements: getEntitlements("free"),
          isPromoOnlyPro: false,
          plan: "free",
          plans: ALL_PLANS,
          shouldShowPromoEndingNotice: false,
          shouldShowTrialEndingNotice: false,
          subscription: null,
          usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 1 } },
        },
      })
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("今の時刻とユーザーのタイムゾーンを渡して、その日の新しい問題を数える", async () => {
      const repo = setup()

      await getUserPlan(USER.id, repo, DEPS)

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "Asia/Tokyo",
      })
    })

    it("ほかのタイムゾーンのユーザーは、そのタイムゾーンを渡す", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "America/Los_Angeles" })

      await getUserPlan(USER.id, repo, DEPS)

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "America/Los_Angeles",
      })
    })

    it("Pro の行があれば Pro で、上限は null。今日の新しい問題も数える。手で付けた Pro の間は申し込みを始められない（manualPro）", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(3)

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          checkout: { ...CHECKOUT_AVAILABLE, blockReason: "manualPro" },
          endsAt: null,
          entitlements: getEntitlements("pro"),
          isPromoOnlyPro: false,
          plan: "pro",
          plans: ALL_PLANS,
          shouldShowPromoEndingNotice: false,
          shouldShowTrialEndingNotice: false,
          subscription: null,
          usage: { dailyNewPassages: { limit: null, used: 3 } },
        },
      })
    })

    it("期限つきの Pro なら、その期限を返す", async () => {
      const repo = setup()
      const endsAt = new Date("2027-01-31T00:00:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間の中なら、行が無くても Pro で期間の終わりを返し、全員 Pro の期間だけで Pro とし、申し込みは期間の終わりまで始められない（promoPeriod）", async () => {
      const repo = setup()
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      const result = await getUserPlan(USER.id, repo, { ...DEPS, promoProUntil })

      expect(result.ok && result.value).toMatchObject({
        checkout: { blockReason: "promoPeriod", isYearlyTrialAvailable: true, promoEndsAt: promoProUntil },
        endsAt: promoProUntil,
        isPromoOnlyPro: true,
        plan: "pro",
        shouldShowPromoEndingNotice: false,
        usage: { dailyNewPassages: { limit: null, used: 0 } },
      })
    })

    it("全員 Pro の期間だけで Pro で、期間の終わりまで 14 日以内なら、終わりの知らせを出す", async () => {
      const repo = setup()
      const promoProUntil = new Date("2026-10-24T15:30:00.000Z")

      const result = await getUserPlan(USER.id, repo, { ...DEPS, promoProUntil })

      expect(result.ok && result.value).toMatchObject({ isPromoOnlyPro: true, shouldShowPromoEndingNotice: true })
    })

    it("期間の終わりまで 14 日以内でも、手で付けた Pro の行で Pro なら、終わりの知らせを出さない", async () => {
      const repo = setup()
      const promoProUntil = new Date("2026-10-24T15:30:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())

      const result = await getUserPlan(USER.id, repo, { ...DEPS, promoProUntil })

      expect(result.ok && result.value).toMatchObject({ isPromoOnlyPro: false, shouldShowPromoEndingNotice: false })
    })

    it("決済の購読があれば、その状態・支払いの期間の単位・請求の期間の終わり・体験の終わり・解約の予約を返し、申し込みは始められない（subscriptionOngoing）", async () => {
      const repo = setup()
      const endsAt = new Date("2026-10-17T00:00:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "year",
        cancelAtPeriodEnd: true,
        endsAt,
        source: "stripe",
        status: "trialing",
        stripeSubscriptionId: "sub_1",
        trialEndsAt: endsAt,
      }))
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ trialUsedAt: new Date("2026-10-10T00:00:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({
        checkout: { blockReason: "subscriptionOngoing", isYearlyTrialAvailable: false, promoEndsAt: null },
        subscription: { billingInterval: "year", cancelAtPeriodEnd: true, endsAt, status: "trialing", trialEndsAt: endsAt },
      })
      expect(repo.stripeCustomerRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("決済の購読が体験中で、体験の終わりまで 3 日以内なら、無料体験の終わりの知らせを出す", async () => {
      const repo = setup()
      const trialEndsAt = new Date("2026-10-13T15:30:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "year",
        endsAt: trialEndsAt,
        source: "stripe",
        status: "trialing",
        stripeSubscriptionId: "sub_1",
        trialEndsAt,
      }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({ plan: "pro", shouldShowTrialEndingNotice: true })
    })

    it("体験中でも、体験の終わりまで 3 日より先なら、無料体験の終わりの知らせを出さない", async () => {
      const repo = setup()
      const trialEndsAt = new Date("2026-10-13T15:30:00.001Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "year",
        endsAt: trialEndsAt,
        source: "stripe",
        status: "trialing",
        stripeSubscriptionId: "sub_1",
        trialEndsAt,
      }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({ plan: "pro", shouldShowTrialEndingNotice: false })
    })

    it("全員 Pro の期間の中でも、決済の購読が支払い中なら、申し込めない理由は subscriptionOngoing（期間の終わりは返す）", async () => {
      const repo = setup()
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "month",
        endsAt: new Date("2026-11-17T00:00:00.000Z"),
        source: "stripe",
        status: "active",
        stripeSubscriptionId: "sub_1",
      }))

      const result = await getUserPlan(USER.id, repo, { ...DEPS, promoProUntil })

      expect(result.ok && result.value).toMatchObject({ checkout: { blockReason: "subscriptionOngoing", promoEndsAt: promoProUntil }, isPromoOnlyPro: false })
    })

    it("手で付けた期限つきの Pro の行は、決済の購読として返さず、期限の前は申し込みを始められない（manualPro）", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: new Date("2027-01-31T00:00:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({ checkout: { ...CHECKOUT_AVAILABLE, blockReason: "manualPro" }, subscription: null })
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、プランも数も読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(401)
      expect(repo.userSubscriptionRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).not.toHaveBeenCalled()
    })

    it("期限を過ぎた行は Free で、申し込みを始められる", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: new Date("2026-10-10T15:30:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, DEPS)

      expect(result.ok && result.value).toMatchObject({
        checkout: CHECKOUT_AVAILABLE,
        endsAt: null,
        plan: "free",
        usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 0 } },
      })
    })

    it("決済をつないでいない環境では、申し込みを始められない（billingUnavailable）", async () => {
      const repo = setup()

      const result = await getUserPlan(USER.id, repo, { ...DEPS, isBillingEnabled: false })

      expect(result.ok && result.value).toMatchObject({ checkout: { blockReason: "billingUnavailable", isYearlyTrialAvailable: true, promoEndsAt: null } })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockRejectedValue(new Error("Database connection failed"))

      await expect(getUserPlan(USER.id, repo, DEPS)).rejects.toThrow()
    })
  })
})
