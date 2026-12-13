import { CHECKOUT_BLOCK_ERROR_CODES, YEARLY_TRIAL_DAYS } from "@repo/domain"

import { createCheckoutSession } from "../../../src/service/billing-service"
import { createMockStripeBillingClient } from "../../fixture/stripe-billing"
import {
  buildStripeCustomer,
  buildUserSubscription,
  createMockStripeCustomerRepository,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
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
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
  }
  const stripeBillingClient = createMockStripeBillingClient()
  stripeBillingClient.createCustomer.mockResolvedValue("cus_new")
  stripeBillingClient.createCheckoutSessionUrl.mockResolvedValue(CHECKOUT_URL)
  repo.stripeCustomerRepository.create.mockImplementation(async (input) => buildStripeCustomer(input))
  const deps = { frontendUrl: FRONTEND_URL, now: FIXED_NOW, promoProUntil: null, stripeBillingClient }
  return { deps, repo, stripeBillingClient }
}

describe("createCheckoutSession", () => {
  describe("正常系", () => {
    it("顧客が無ければ作って覚え、初めての年額には体験（体験の日数の後に終わる）を付ける", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await createCheckoutSession(USER.id, { interval: "year" }, repo, deps)

      const trialEndsAt = new Date(FIXED_NOW.getTime() + YEARLY_TRIAL_DAYS * 86_400_000)
      expect(result).toEqual({ ok: true, value: { hasTrial: true, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCustomer).toHaveBeenCalledWith(USER.id)
      expect(repo.stripeCustomerRepository.create).toHaveBeenCalledWith({ stripeCustomerId: "cus_new", userId: USER.id })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith({
        cancelUrl: `${FRONTEND_URL}/settings/plan`,
        customerId: "cus_new",
        interval: "year",
        submitMessage: expect.stringContaining("2026 年 10 月 18 日 00:30"),
        successUrl: `${FRONTEND_URL}/settings/plan/checkout/complete?interval=year`,
        termsOfServiceMessage: expect.stringContaining(`${FRONTEND_URL}/legal/terms`),
        trialEndsAt,
        userId: USER.id,
      })
    })

    it("年額の体験を使ったことがあれば（2 回目）、体験なしの Session を作る", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer({ trialUsedAt: new Date("2026-09-01T00:00:00.000Z") }))

      const result = await createCheckoutSession(USER.id, { interval: "year" }, repo, deps)

      expect(result).toEqual({ ok: true, value: { hasTrial: false, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({ customerId: "cus_test", trialEndsAt: null }))
    })

    it("月額は体験なしで、顧客があれば作らない", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())

      const result = await createCheckoutSession(USER.id, { interval: "month" }, repo, deps)

      expect(result).toEqual({ ok: true, value: { hasTrial: false, url: CHECKOUT_URL } })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({ interval: "month", trialEndsAt: null }))
    })

    it("手で付けた Pro でも申し込める", async () => {
      const { deps, repo } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())

      const result = await createCheckoutSession(USER.id, { interval: "month" }, repo, deps)

      expect(result.ok).toBe(true)
    })
  })

  describe("異常系", () => {
    it("決済をつないでいなければ 503 で、何も読まない", async () => {
      const { deps, repo } = setup()

      const result = await createCheckoutSession(USER.id, { interval: "month" }, repo, { ...deps, stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503, type: "SERVICE_UNAVAILABLE" }), ok: false })
      expect(repo.userRepository.findById).not.toHaveBeenCalled()
    })

    it("ユーザーが居なければ 401", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await createCheckoutSession(USER.id, { interval: "month" }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 401 }), ok: false })
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("全員 Pro の期間の中なら 409（promo_period）で、Stripe を呼ばない", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await createCheckoutSession(USER.id, { interval: "year" }, repo, { ...deps, promoProUntil: new Date(FIXED_NOW.getTime() + 1) })

      expect(result).toEqual({
        error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.promoPeriod, path: [] })], statusCode: 409 }),
        ok: false,
      })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("支払いの続いている決済の購読があれば 409（subscription_ongoing）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ source: "stripe", status: "past_due", stripeSubscriptionId: "sub_1" }))

      const result = await createCheckoutSession(USER.id, { interval: "month" }, repo, deps)

      expect(result).toEqual({
        error: expect.objectContaining({ details: [expect.objectContaining({ code: CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing })], statusCode: 409 }),
        ok: false,
      })
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("Stripe の呼び出しに失敗したら例外が伝播する", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.createCheckoutSessionUrl.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(createCheckoutSession(USER.id, { interval: "month" }, repo, deps)).rejects.toThrow()
    })
  })
})
