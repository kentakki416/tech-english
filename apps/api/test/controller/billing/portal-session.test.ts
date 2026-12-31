import request from "supertest"

import { stripeCustomers } from "@repo/db"

import type { IStripeBillingClient } from "../../../src/client/stripe-billing"
import { BillingPortalSessionController } from "../../../src/controller/billing/portal-session"
import { DrizzleStripeCustomerRepository } from "../../../src/repository/drizzle/stripe-customer-repository"
import { billingRouter } from "../../../src/routes/billing-router"
import { createMockStripeBillingClient } from "../../fixture/stripe-billing"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const FRONTEND_URL = "https://app.example.com"
const PORTAL_URL = "https://billing.stripe.com/p/session/test"

const stripeBillingClient = createMockStripeBillingClient()

/**
 * 支払いの管理を開く API だけを登録した app を作る。Stripe の client を client にする
 */
const buildPortalApp = (client: IStripeBillingClient | null) => {
  const app = createTestApp()
  app.use("/api/billing", billingRouter({
    portalSession: new BillingPortalSessionController(
      { stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb) },
      { frontendUrl: FRONTEND_URL, stripeBillingClient: client },
    ),
  }))
  attachUnhandledExceptionHandler(app)
  return app
}

const app = buildPortalApp(stripeBillingClient)

beforeEach(async () => {
  await cleanupTestData()
  vi.clearAllMocks()
  stripeBillingClient.createPortalSessionUrl.mockResolvedValue(PORTAL_URL)
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/billing/portal-session", () => {
  describe("正常系", () => {
    it("自分の顧客の Customer Portal の URL を返す（戻り先はプランの画面）", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_portal", userId: user.id })

      const res = await request(app).post("/api/billing/portal-session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ url: PORTAL_URL })
      expect(stripeBillingClient.createPortalSessionUrl).toHaveBeenCalledWith({ customerId: "cus_portal", returnUrl: `${FRONTEND_URL}/settings/plan` })
    })
  })

  describe("異常系", () => {
    it("申し込んだことが無い（顧客が無い）なら 404", async () => {
      const { token } = await createTestUser()

      const res = await request(app).post("/api/billing/portal-session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(404)
      expect(stripeBillingClient.createPortalSessionUrl).not.toHaveBeenCalled()
    })

    it("決済をつないでいない環境では 503", async () => {
      const { token } = await createTestUser()

      const res = await request(buildPortalApp(null)).post("/api/billing/portal-session").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(503)
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).post("/api/billing/portal-session")

      expect(res.status).toBe(401)
    })
  })
})
