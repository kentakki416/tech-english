import { getCompletedCheckoutSession } from "../../../src/service/billing-service"
import { buildStripeSubscriptionSnapshot, createMockStripeBillingClient } from "../../fixture/stripe-billing"
import { buildStripeCustomer, createMockStripeCustomerRepository, USER } from "../plan-service/fixtures"

const SESSION_ID = "cs_test_completed"

/**
 * 顧客 cus_test の Session でできた、年額 7,800 円の体験中の購読
 */
const COMPLETED_SUBSCRIPTION = {
  ...buildStripeSubscriptionSnapshot({ interval: "year", status: "trialing", trialEnd: new Date("2027-01-01T00:00:00.000Z") }),
  amount: 7_800,
  currency: "jpy",
}

/**
 * repo と Stripe の client のモックを作る。既定は顧客 cus_test があり、その顧客の完了した Session を読める
 */
const setup = () => {
  const repo = { stripeCustomerRepository: createMockStripeCustomerRepository() }
  repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
  const stripeBillingClient = createMockStripeBillingClient()
  stripeBillingClient.retrieveCompletedCheckoutSession.mockResolvedValue({ customerId: "cus_test", subscription: COMPLETED_SUBSCRIPTION })
  return { deps: { stripeBillingClient }, repo, stripeBillingClient }
}

describe("getCompletedCheckoutSession", () => {
  describe("正常系", () => {
    it("自分の顧客の完了した Session なら、その購読と次の請求の金額を返す", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, deps)

      expect(result).toEqual({ ok: true, value: COMPLETED_SUBSCRIPTION })
      expect(repo.stripeCustomerRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(stripeBillingClient.retrieveCompletedCheckoutSession).toHaveBeenCalledWith(SESSION_ID)
    })
  })

  describe("異常系", () => {
    it("ほかの顧客の Session なら 404（あることを知らせない）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.retrieveCompletedCheckoutSession.mockResolvedValue({ customerId: "cus_other", subscription: COMPLETED_SUBSCRIPTION })

      const result = await getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404 }), ok: false })
    })

    it("Session が無い・完了していない（client が null を返す）なら 404", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.retrieveCompletedCheckoutSession.mockResolvedValue(null)

      const result = await getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404 }), ok: false })
    })

    it("Stripe の顧客が無ければ、Stripe を呼ばずに 404", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(null)

      const result = await getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404 }), ok: false })
      expect(stripeBillingClient.retrieveCompletedCheckoutSession).not.toHaveBeenCalled()
    })

    it("Stripe から読めなければ例外が伝播する（404 にしない）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.retrieveCompletedCheckoutSession.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, deps)).rejects.toThrow()
    })

    it("決済をつないでいなければ 503", async () => {
      const { repo } = setup()

      const result = await getCompletedCheckoutSession({ sessionId: SESSION_ID, userId: USER.id }, repo, { stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503 }), ok: false })
    })
  })
})
