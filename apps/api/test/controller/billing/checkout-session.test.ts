import request from "supertest"

import { eq, stripeCustomers, userSubscriptions } from "@repo/db"
import { CHECKOUT_BLOCK_ERROR_CODES, CHECKOUT_SESSION_LIFETIME_MINUTES, YEARLY_TRIAL_DAYS } from "@repo/domain"

import type { IStripeBillingClient } from "../../../src/client/stripe-billing"
import { BillingCheckoutSessionController } from "../../../src/controller/billing/checkout-session"
import { DrizzleStripeCustomerRepository } from "../../../src/repository/drizzle/stripe-customer-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { billingRouter } from "../../../src/routes/billing-router"
import { createMockStripeBillingClient } from "../../fixture/stripe-billing"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const FRONTEND_URL = "https://app.example.com"
const CHECKOUT_URL = "https://checkout.stripe.com/c/pay/cs_test"
const NOW = new Date("2026-12-10T00:00:00.000Z")

const stripeBillingClient = createMockStripeBillingClient()

/**
 * 申し込みの開始の API だけを登録した app を作る。全員 Pro の期間の終わりを promoProUntil、Stripe の client を client にする
 */
const buildCheckoutApp = (promoProUntil: Date | null, client: IStripeBillingClient | null) => {
  const app = createTestApp()
  app.use("/api/billing", billingRouter({
    checkoutSession: new BillingCheckoutSessionController(
      {
        stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb),
        transactionRunner: new DrizzleTransactionRunner(testDb),
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
      },
      { frontendUrl: FRONTEND_URL, promoProUntil, stripeBillingClient: client },
    ),
  }))
  attachUnhandledExceptionHandler(app)
  return app
}

const app = buildCheckoutApp(null, stripeBillingClient)

beforeEach(async () => {
  await cleanupTestData()
  vi.clearAllMocks()
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
  stripeBillingClient.createCustomer.mockResolvedValue("cus_created")
  stripeBillingClient.createCheckoutSessionUrl.mockResolvedValue(CHECKOUT_URL)
  stripeBillingClient.listSubscriptions.mockResolvedValue([])
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/billing/checkout-session", () => {
  describe("正常系", () => {
    it("初めての年額は、顧客を作って覚え、体験つきの Session の URL を返す", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "year" })

      const trialEndsAt = new Date(NOW.getTime() + YEARLY_TRIAL_DAYS * 86_400_000 + CHECKOUT_SESSION_LIFETIME_MINUTES * 60_000)
      expect(res.status).toBe(200)
      expect(res.body).toEqual({ has_trial: true, trial_ends_at: trialEndsAt.toISOString(), url: CHECKOUT_URL })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({
        customerId: "cus_created",
        interval: "year",
        successUrl: "https://app.example.com/settings/plan/checkout/complete?interval=year&session_id={CHECKOUT_SESSION_ID}",
        trialEndsAt,
        userId: user.id,
      }))
      const [customer] = await testDb.select().from(stripeCustomers).where(eq(stripeCustomers.userId, user.id))
      expect(customer).toMatchObject({ stripeCustomerId: "cus_created", trialUsedAt: null })
    })

    it("年額の体験を使ったことがあれば（2 回目）、体験なしの Session になる", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_used", trialUsedAt: new Date("2026-11-01T00:00:00.000Z"), userId: user.id })

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "year" })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ has_trial: false, trial_ends_at: null, url: CHECKOUT_URL })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.expireOpenCheckoutSessions).toHaveBeenCalledWith("cus_used")
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({ customerId: "cus_used", trialEndsAt: null }))
    })

    it("月額は体験なしの Session になる", async () => {
      const { token } = await createTestUser()

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ has_trial: false, trial_ends_at: null, url: CHECKOUT_URL })
      expect(stripeBillingClient.createCheckoutSessionUrl).toHaveBeenCalledWith(expect.objectContaining({ interval: "month", trialEndsAt: null }))
    })
  })

  describe("異常系", () => {
    it("全員 Pro の期間の中なら 409（promo_period）で、Stripe を呼ばない", async () => {
      const { token } = await createTestUser()
      const promoApp = buildCheckoutApp(new Date("2027-01-31T00:00:00.000Z"), stripeBillingClient)

      const res = await request(promoApp).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" })

      expect(res.status).toBe(409)
      expect(res.body).toEqual({
        details: [{ code: CHECKOUT_BLOCK_ERROR_CODES.promoPeriod, message: expect.any(String), path: [] }],
        error: expect.any(String),
        status_code: 409,
      })
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("手で付けた期限なしの Pro の行があれば 409（manual_pro）で、Stripe を呼ばない", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id })

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "year" })

      expect(res.status).toBe(409)
      expect(res.body.details[0].code).toBe(CHECKOUT_BLOCK_ERROR_CODES.manualPro)
      expect(stripeBillingClient.createCustomer).not.toHaveBeenCalled()
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("支払いの続いている決済の購読があれば 409（subscription_ongoing）", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        status: "active",
        stripeSubscriptionId: "sub_ongoing",
        userId: user.id,
      })

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "year" })

      expect(res.status).toBe(409)
      expect(res.body.details[0].code).toBe(CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing)
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("webhook が遅れて購読の行がまだ無い間の 2 回目の申し込みは、Stripe の購読を見て 409（subscription_ongoing）にし、開いている Checkout を閉じる", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_paid", userId: user.id })
      stripeBillingClient.listSubscriptions.mockResolvedValue([{ status: "active", trialStart: null }])

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" })

      expect(res.status).toBe(409)
      expect(res.body.details[0].code).toBe(CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing)
      expect(stripeBillingClient.expireOpenCheckoutSessions).toHaveBeenCalledWith("cus_paid")
      expect(stripeBillingClient.listSubscriptions).toHaveBeenCalledWith("cus_paid")
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
      expect(await testDb.$count(userSubscriptions, eq(userSubscriptions.userId, user.id))).toBe(0)
    })

    it("同じ人の申し込みが同時に届いても 1 つずつ進み、後の方は先の方の Checkout を作り終えてから閉じる", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_twice", userId: user.id })
      /**
       * Stripe の開いている Checkout を真似る。作り終えた時点で開き、閉じる処理で全部閉じる
       */
      const openSessionIds = new Set<string>()
      const stripeSteps: string[] = []
      stripeBillingClient.expireOpenCheckoutSessions.mockImplementation(async () => {
        stripeSteps.push("expire")
        openSessionIds.clear()
      })
      stripeBillingClient.createCheckoutSessionUrl.mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 200))
        const sessionId = `cs_test_${stripeSteps.length}`
        openSessionIds.add(sessionId)
        stripeSteps.push("created")
        return CHECKOUT_URL
      })

      const [first, second] = await Promise.all([
        request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" }),
        request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" }),
      ])

      expect([first.status, second.status]).toEqual([200, 200])
      expect(stripeSteps).toEqual(["expire", "created", "expire", "created"])
      expect(openSessionIds.size).toBe(1)
    })

    it("決済をつないでいない環境では 503", async () => {
      const { token } = await createTestUser()

      const res = await request(buildCheckoutApp(null, null)).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send({ interval: "month" })

      expect(res.status).toBe(503)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 503 })
    })

    it.each([[{}], [{ interval: "week" }]])("interval が月額・年額でない %j なら 400", async (body) => {
      const { token } = await createTestUser()

      const res = await request(app).post("/api/billing/checkout-session").set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(400)
      expect(stripeBillingClient.createCheckoutSessionUrl).not.toHaveBeenCalled()
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).post("/api/billing/checkout-session").send({ interval: "month" })

      expect(res.status).toBe(401)
    })
  })
})
