import { createPortalSession } from "../../../src/service/billing-service"
import { createMockStripeBillingClient } from "../../fixture/stripe-billing"
import { buildStripeCustomer, createMockStripeCustomerRepository, USER } from "../plan-service/fixtures"

const FRONTEND_URL = "https://app.example.com"
const PORTAL_URL = "https://billing.stripe.com/p/session/test"

/**
 * repo と Stripe の client のモックを作る。既定は顧客 cus_test があり、Customer Portal の URL を返す
 */
const setup = () => {
  const repo = { stripeCustomerRepository: createMockStripeCustomerRepository() }
  repo.stripeCustomerRepository.findByUserId.mockResolvedValue(buildStripeCustomer())
  const stripeBillingClient = createMockStripeBillingClient()
  stripeBillingClient.createPortalSessionUrl.mockResolvedValue(PORTAL_URL)
  return { deps: { frontendUrl: FRONTEND_URL, stripeBillingClient }, repo, stripeBillingClient }
}

describe("createPortalSession", () => {
  describe("正常系", () => {
    it("顧客の Customer Portal を、戻り先をプランの画面にして開く", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await createPortalSession(USER.id, repo, deps)

      expect(result).toEqual({ ok: true, value: { url: PORTAL_URL } })
      expect(repo.stripeCustomerRepository.findByUserId).toHaveBeenCalledWith(USER.id)
      expect(stripeBillingClient.createPortalSessionUrl).toHaveBeenCalledWith({ customerId: "cus_test", returnUrl: `${FRONTEND_URL}/settings/plan` })
    })
  })

  describe("異常系", () => {
    it("顧客が無ければ 404", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByUserId.mockResolvedValue(null)

      const result = await createPortalSession(USER.id, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 404 }), ok: false })
      expect(stripeBillingClient.createPortalSessionUrl).not.toHaveBeenCalled()
    })

    it("決済をつないでいなければ 503", async () => {
      const { deps, repo } = setup()

      const result = await createPortalSession(USER.id, repo, { ...deps, stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503 }), ok: false })
    })

    it("Stripe の呼び出しに失敗したら例外が伝播する", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.createPortalSessionUrl.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(createPortalSession(USER.id, repo, deps)).rejects.toThrow()
    })
  })
})
