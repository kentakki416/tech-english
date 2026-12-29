import request from "supertest"

import { stripeCustomers } from "@repo/db"

import type { IStripeBillingClient } from "../../../src/client/stripe-billing"
import { BillingGetCheckoutSessionController } from "../../../src/controller/billing/get-checkout-session"
import { DrizzleStripeCustomerRepository } from "../../../src/repository/drizzle/stripe-customer-repository"
import { billingRouter } from "../../../src/routes/billing-router"
import { buildStripeSubscriptionSnapshot, createMockStripeBillingClient } from "../../fixture/stripe-billing"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const SESSION_ID = "cs_test_a1B2c3"

const stripeBillingClient = createMockStripeBillingClient()

/**
 * 完了した申し込みを読む API だけを登録した app を作る。Stripe の client を client にする
 */
const buildGetCheckoutSessionApp = (client: IStripeBillingClient | null) => {
  const app = createTestApp()
  app.use("/api/billing", billingRouter({
    getCheckoutSession: new BillingGetCheckoutSessionController(
      { stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb) },
      { stripeBillingClient: client },
    ),
  }))
  attachUnhandledExceptionHandler(app)
  return app
}

const app = buildGetCheckoutSessionApp(stripeBillingClient)

/**
 * 顧客 customerId の Session でできた、月額 980 円の active の購読（2026-12-01 から 2027-01-01）を Stripe から読めるようにする
 */
const arrangeCompletedSession = (customerId: string) => {
  stripeBillingClient.retrieveCompletedCheckoutSession.mockResolvedValue({
    customerId,
    subscription: { ...buildStripeSubscriptionSnapshot(), amount: 980, currency: "jpy" },
  })
}

beforeEach(async () => {
  await cleanupTestData()
  vi.clearAllMocks()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/billing/checkout-session/:id", () => {
  describe("正常系", () => {
    it("自分の完了した申し込みでできた購読と、次の請求の金額を返す", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_mine", userId: user.id })
      arrangeCompletedSession("cus_mine")

      const res = await request(app).get(`/api/billing/checkout-session/${SESSION_ID}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        amount: 980,
        cancel_at_period_end: false,
        currency: "jpy",
        current_period_ends_at: "2027-01-01T00:00:00.000Z",
        interval: "month",
        status: "active",
        trial_ends_at: null,
      })
      expect(stripeBillingClient.retrieveCompletedCheckoutSession).toHaveBeenCalledWith(SESSION_ID)
    })
  })

  describe("異常系", () => {
    it("ほかの人の顧客の Session なら 404", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_mine", userId: user.id })
      arrangeCompletedSession("cus_someone_else")

      const res = await request(app).get(`/api/billing/checkout-session/${SESSION_ID}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(404)
    })

    it("申し込んだことが無い（顧客が無い）なら 404", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get(`/api/billing/checkout-session/${SESSION_ID}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(404)
      expect(stripeBillingClient.retrieveCompletedCheckoutSession).not.toHaveBeenCalled()
    })

    it("Checkout Session の ID の形でなければ 400 で、Stripe を呼ばない", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/billing/checkout-session/sub_123").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(400)
      expect(stripeBillingClient.retrieveCompletedCheckoutSession).not.toHaveBeenCalled()
    })

    it("決済をつないでいない環境では 503", async () => {
      const { token } = await createTestUser()

      const res = await request(buildGetCheckoutSessionApp(null)).get(`/api/billing/checkout-session/${SESSION_ID}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(503)
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get(`/api/billing/checkout-session/${SESSION_ID}`)

      expect(res.status).toBe(401)
    })
  })
})
