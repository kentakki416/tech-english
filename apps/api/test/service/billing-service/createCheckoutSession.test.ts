import { CHECKOUT_BLOCK_ERROR_CODES, CHECKOUT_SESSION_LIFETIME_MINUTES, YEARLY_TRIAL_DAYS } from "@repo/domain"

import { createCheckoutSession } from "../../../src/service/billing-service"
import { createMockStripeBillingClient } from "../../fixture/stripe-billing"
import {
  buildStripeCustomer,
  buildUserSubscription,
  createMockStripeCustomerRepository,
  createMockTransactionRunner,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
  TX,
  USER,
} from "../plan-service/fixtures"

const FRONTEND_URL = "https://app.example.com"
const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_test"

/**
 * repo と Stripe の client のモックを作る。既定は顧客が無く（作ると cus_new）、Checkout の URL を返す
 */
const setup = () => {
  const repo = {
    stripeCustomerRepository: createMockStripeCustomerRepository(),
    transactionRunner: createMockTransactionRunner(),
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
  }
  const stripeBillingClient = createMockStripeBillingClient()
  stripeBillingClient.createCustomer.mockResolvedValue("cus_new")
  stripeBillingClient.createCheckoutSessionUrl.mockResolvedValue(CHECKOUT_URL)
  /**
   * 顧客を作ったら、その後の読み出しでその顧客を返す
   */
  repo.stripeCustomerRepository.create.mockImplementation(async (input) => {
    const customer = buildStripeCustomer(input)
    repo.stripeCustomerRepository.findByUserId.mockResolvedValue(customer)
    return customer
  })
  const deps = { frontendUrl: FRONTEND_URL, now: FIXED_NOW, promoProUntil: null, stripeBillingClient }
  return { deps, repo, stripeBillingClient }
}

describe("createCheckoutSession", () => {
  describe("正常系", () => {
    it("顧客が無ければ作って覚え、初めての年額には体験（体験の日数の後に終わる）を付ける", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, deps)

      const trialEndsAt = new Date(FIXED_NOW.getTime() + YEARLY_TRIAL_DAYS * 86_400_000 + CHECKOUT_SESSION_LIFETIME_MINUTES * 60_000)
      expect(result).toEqual({ ok: true, value: { hasTrial: true, trialEndsAt, url: CHECKOUT_URL } })
      expect(repo.transactionRunner.run).toHaveBeenCalledWith(expect.any(Function), { lockTimeoutMs: 5_000 })
      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(repo.stripeCustomerRepository.findByUserId).toHaveBeenCalledWith(USER.id, { fromPrimary: true })
      expect(repo.stripeCustomerRepository.findByUserId).toHaveBeenLastCalledWith(USER.id, { tx: TX })
      expect(repo.stripeCustomerRepository.create.mock.invocationCallOrder[0])
        .toBeLessThan(vi.mocked(repo.transactionRunner.run).mock.invocationCallOrder[0])
      expect(stripeBillingClient.createCustomer).toHaveBeenCalledWith(USER)
      expect(stripeBillingClient.expireOpenCheckoutSessions).toHaveBeenCalledWith("cus_new")
      expect(stripeBillingClient.listSubscriptions).toHaveBeenCalledWith("cus_new")
      expect(repo.stripeCustomerRepository.create).toHaveBeenCalledWith({ stripeCustomerId: "cus_new", userId: USER.id })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith({
        cancelUrl: `${FRONTEND_URL}/settings/plan`,
        customerId: "cus_new",
        interval: "year",
        submitMessage: expect.stringContaining("2026 年 10 月 18 日 01:30"),
        successUrl: `${FRONTEND_URL}/settings/plan/checkout/complete?interval=year&session_id={CHECKOUT_SESSION_ID}`,
        termsOfServiceMessage: expect.stringContaining(`${FRONTEND_URL}/legal/terms`),
        trialEndsAt,
        userId: USER.id,
      })
    })

    it("年額の体験を使ったことがあれば（2 回目）、体験なしの Session を作る", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ trialUsedAt: new Date("2026-09-01T00:00:00.000Z") }))

      const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { hasTrial: false, trialEndsAt: null, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({
        customerId: "cus_test",
        submitMessage: expect.stringContaining("解約するまで 1 年ごとに自動で更新されます"),
        trialEndsAt: null,
      }))
    })

    it("月額は体験なしで、顧客があれば作らず、開いている Checkout を閉じてから Stripe の購読を見て Session を作る", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
      stripeBillingClient.listSubscriptions.mockResolvedValue([
        { status: "canceled", trialStart: null },
        { status: "incomplete_expired", trialStart: null },
      ])

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { hasTrial: false, trialEndsAt: null, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.expireOpenCheckoutSessions).toHaveBeenCalledWith("cus_test")
      expect(stripeBillingClient.listSubscriptions).toHaveBeenCalledWith("cus_test")
      expect(stripeBillingClient.expireOpenCheckoutSessions.mock.invocationCallOrder[0])
        .toBeLessThan(stripeBillingClient.listSubscriptions.mock.invocationCallOrder[0])
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({
        interval: "month",
        submitMessage: expect.stringContaining("解約するまで 1 か月ごとに自動で更新されます"),
        successUrl: `${FRONTEND_URL}/settings/plan/checkout/complete?interval=month&session_id={CHECKOUT_SESSION_ID}`,
        trialEndsAt: null,
      }))
    })

    it("体験を使った記録が DB に無くても、Stripe の購読に体験の始まりがあれば（webhook の前に解約した体験）、体験なしの Session を作る", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
      stripeBillingClient.listSubscriptions.mockResolvedValue([{ status: "canceled", trialStart: new Date("2026-10-01T00:00:00.000Z") }])

      const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: { hasTrial: false, trialEndsAt: null, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({ trialEndsAt: null }))
    })

    it("手で付けた Pro の期限が過ぎていれば申し込める（期限ちょうどの境界値）", async () => {
      const { deps, repo } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: FIXED_NOW }))

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)

      expect(result.ok).toBe(true)
    })
  })

  describe("異常系", () => {
    it("決済をつないでいなければ 503 で、何も読まない", async () => {
      const { deps, repo } = setup()

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, { ...deps, stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503, type: "SERVICE_UNAVAILABLE" }), ok: false })
      expect(repo.userRepository.findById).not.toHaveBeenCalled()
    })

    it("ユーザーが居なければ 401", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 401 }), ok: false })
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("全員 Pro の期間の中なら 409（promo_period）で、Stripe を呼ばない", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, { ...deps, promoProUntil: new Date(FIXED_NOW.getTime() + 1) })

      expect(result).toEqual({
        error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.promoPeriod, path: [] })], statusCode: 409 }),
        ok: false,
      })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it.each([
      ["期限なし", null],
      ["期限の 1 ミリ秒前", new Date(FIXED_NOW.getTime() + 1)],
    ])("手で付けた Pro の期間の中（%s）なら 409（manual_pro）で、Stripe を呼ばない", async (_label, endsAt) => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt }))

      const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, deps)

      expect(result).toEqual({
        error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.manualPro, path: [] })], statusCode: 409 }),
        ok: false,
      })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("支払いの続いている決済の購読があれば 409（subscription_ongoing）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ source: "stripe", status: "past_due", stripeSubscriptionId: "sub_1" }))

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)

      expect(result).toEqual({
        error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing })], statusCode: 409 }),
        ok: false,
      })
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it.each(["active", "past_due", "trialing"] as const)(
      "webhook が遅れて購読の行がまだ無くても、Stripe に %s の購読があれば 409（subscription_ongoing）で、Session を作らない",
      async (status) => {
        const { deps, repo, stripeBillingClient } = setup()
        repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
        stripeBillingClient.listSubscriptions.mockResolvedValue([{ status: "canceled", trialStart: null }, { status, trialStart: null }])

        const result = await createCheckoutSession({ interval: "year", userId: USER.id }, repo, deps)

        expect(result).toEqual({
          error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing })], statusCode: 409 }),
          ok: false,
        })
        expect(stripeBillingClient.expireOpenCheckoutSessions).toHaveBeenCalledWith("cus_test")
        expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
      },
    )

    it("開いている Checkout を閉じられなければ例外が伝播し、Session を作らない", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
      stripeBillingClient.expireOpenCheckoutSessions.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)).rejects.toThrow()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("ロックの中でユーザーが消えていたら（退会が先に終わった）401 で、Checkout を閉じも作りもしない", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
      repo.userRepository.lockUser.mockResolvedValue(false)

      const result = await createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 401 }), ok: false })
      expect(stripeBillingClient.expireOpenCheckoutSessions).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("Stripe の呼び出しに失敗したら例外が伝播する", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.createCheckoutSessionUrl.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(createCheckoutSession({ interval: "month", userId: USER.id }, repo, deps)).rejects.toThrow()
    })
  })
})
