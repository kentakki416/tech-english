import express from "express"
import request from "supertest"

import { eq, stripeCustomers, stripeWebhookEvents, userPlanChanges, users, userSubscriptions } from "@repo/db"
import { SUBSCRIPTION_RENEWAL_GRACE_DAYS } from "@repo/domain"
import { LoggerFactory } from "@repo/logger"

import type { IStripeBillingClient } from "../../../src/client/stripe-billing"
import { STRIPE_WEBHOOK_PATH } from "../../../src/const"
import { BillingWebhookController } from "../../../src/controller/billing/webhook"
import { authMiddleware } from "../../../src/middleware/auth"
import { DrizzleStripeCustomerRepository } from "../../../src/repository/drizzle/stripe-customer-repository"
import { DrizzleStripeWebhookEventRepository } from "../../../src/repository/drizzle/stripe-webhook-event-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserPlanChangeRepository } from "../../../src/repository/drizzle/user-plan-change-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { mountStripeWebhook } from "../../../src/routes/billing-router"
import { buildSignedStripeEvent, buildStripeSubscriptionSnapshot, createWebhookTestStripeBillingClient } from "../../fixture/stripe-billing"
import { attachUnhandledExceptionHandler, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const repo = {
  stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb),
  stripeWebhookEventRepository: new DrizzleStripeWebhookEventRepository(testDb),
  transactionRunner: new DrizzleTransactionRunner(testDb),
  userPlanChangeRepository: new DrizzleUserPlanChangeRepository(testDb),
  userRepository: new DrizzleUserRepository(testDb),
  userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
}

/**
 * 本番（src/index.ts）と同じく、webhook のパスだけ express.json() より前に express.raw() で受ける app を作る
 */
const buildWebhookApp = (stripeBillingClient: IStripeBillingClient | null) => {
  const app = express()
  app.use(STRIPE_WEBHOOK_PATH, express.raw({ type: "application/json" }))
  app.use(express.json())
  app.use(authMiddleware)
  mountStripeWebhook(app, new BillingWebhookController(repo, { stripeBillingClient }))
  attachUnhandledExceptionHandler(app)
  return app
}

const { client, retrieveSubscription } = createWebhookTestStripeBillingClient()
const app = buildWebhookApp(client)

/**
 * 2026-12-01 から 2027-01-01 の請求の期間
 */
const FIRST_PERIOD = { currentPeriodEnd: new Date("2027-01-01T00:00:00.000Z"), currentPeriodStart: new Date("2026-12-01T00:00:00.000Z") }
/**
 * 更新した後の 2027-01-01 から 2027-02-01 の請求の期間
 */
const SECOND_PERIOD = { currentPeriodEnd: new Date("2027-02-01T00:00:00.000Z"), currentPeriodStart: new Date("2027-01-01T00:00:00.000Z") }

/**
 * 更新する購読が Pro でいられる終わり（請求の期間の終わりに、更新の余裕の日数を足した時刻）を返す
 */
const addRenewalGrace = (periodEnd: Date): Date => new Date(periodEnd.getTime() + SUBSCRIPTION_RENEWAL_GRACE_DAYS * 86_400_000)

/**
 * 種類（type）のイベントの、顧客 cus_test の購読 sub_test を指す Stripe のオブジェクトを作る
 */
const buildSubscriptionEventObject = (id: string, type: string): Record<string, unknown> => {
  if (type === "checkout.session.completed") return { id: `cs_${id}`, customer: "cus_test", object: "checkout.session", subscription: "sub_test" }
  if (type.startsWith("invoice.")) {
    return { id: `in_${id}`, customer: "cus_test", object: "invoice", parent: { subscription_details: { subscription: "sub_test" }, type: "subscription_details" } }
  }
  return { id: "sub_test", customer: "cus_test", object: "subscription" }
}

/**
 * 顧客 cus_test の購読 sub_test のイベント（種類は type）に署名を付けて webhook に送る
 */
const postSubscriptionEvent = async (id: string, type: string) => {
  const object = buildSubscriptionEventObject(id, type)
  const { payload, signature } = buildSignedStripeEvent({ id, object, type })
  return request(app).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "application/json").set("stripe-signature", signature).send(payload)
}

/**
 * Stripe の顧客 cus_test を持つユーザーを作る
 */
const createCustomerUser = async () => {
  const { user } = await createTestUser()
  await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_test", userId: user.id })
  return user
}

/**
 * ユーザーのプランの変更の履歴を、足した順に返す
 */
const listPlanChanges = async (userId: number) =>
  testDb.select().from(userPlanChanges).where(eq(userPlanChanges.userId, userId)).orderBy(userPlanChanges.id)

beforeEach(async () => {
  await cleanupTestData()
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date("2026-12-10T00:00:00.000Z"), toFake: ["Date"] })
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/billing/webhook", () => {
  describe("正常系", () => {
    it("Free → Pro（月額）→ 解約の予約 → 期間の終わりに Free を、行と履歴に反映する", async () => {
      const user = await createCustomerUser()

      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(FIRST_PERIOD))
      const created = await postSubscriptionEvent("evt_created", "customer.subscription.created")
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...FIRST_PERIOD, cancelAtPeriodEnd: true }))
      const scheduled = await postSubscriptionEvent("evt_cancel_scheduled", "customer.subscription.updated")
      vi.setSystemTime(FIRST_PERIOD.currentPeriodEnd)
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...FIRST_PERIOD, cancelAtPeriodEnd: true, status: "canceled" }))
      const deleted = await postSubscriptionEvent("evt_deleted", "customer.subscription.deleted")

      expect([created.status, scheduled.status, deleted.status]).toEqual([200, 200, 200])
      expect(created.body).toEqual({ received: true })
      const [subscription] = await testDb.select().from(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      expect(subscription).toMatchObject({
        billingInterval: "month",
        cancelAtPeriodEnd: true,
        endsAt: FIRST_PERIOD.currentPeriodEnd,
        plan: "pro",
        source: "stripe",
        status: "canceled",
        stripeSubscriptionId: "sub_test",
      })
      /**
       * 解約を予約すると更新の余裕が無くなり、Pro の終わりが請求の期間の終わりに縮む。期間の終わりの削除の知らせが届く時刻には
       * 行の期限で Free になっているので、削除の知らせでは履歴を足さない
       */
      expect(await listPlanChanges(user.id)).toEqual([
        expect.objectContaining({
          endsAt: addRenewalGrace(FIRST_PERIOD.currentPeriodEnd),
          fromPlan: "free",
          reason: "customer.subscription.created",
          source: "stripe",
          toPlan: "pro",
        }),
        expect.objectContaining({ endsAt: FIRST_PERIOD.currentPeriodEnd, fromPlan: "pro", reason: "customer.subscription.updated", toPlan: "pro" }),
      ])
    })

    it("期間の途中で購読が終わったら（即時の解約）、pro → free の履歴を足す", async () => {
      const user = await createCustomerUser()
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(FIRST_PERIOD))
      await postSubscriptionEvent("evt_created", "customer.subscription.created")
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...FIRST_PERIOD, status: "canceled" }))

      const res = await postSubscriptionEvent("evt_deleted", "customer.subscription.deleted")

      expect(res.status).toBe(200)
      expect(await listPlanChanges(user.id)).toEqual([
        expect.objectContaining({ fromPlan: "free", toPlan: "pro" }),
        expect.objectContaining({ endsAt: null, fromPlan: "pro", reason: "customer.subscription.deleted", source: "stripe", toPlan: "free" }),
      ])
    })

    it("同じイベントを 2 回受けても、反映は 1 回で履歴は 1 行（2 回目は Stripe から読まない）", async () => {
      const user = await createCustomerUser()
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(FIRST_PERIOD))

      const first = await postSubscriptionEvent("evt_same", "checkout.session.completed")
      const second = await postSubscriptionEvent("evt_same", "checkout.session.completed")

      expect([first.status, second.status]).toEqual([200, 200])
      expect(retrieveSubscription).toHaveBeenCalledTimes(1)
      expect(await listPlanChanges(user.id)).toHaveLength(1)
      expect(await testDb.$count(stripeWebhookEvents, eq(stripeWebhookEvents.eventId, "evt_same"))).toBe(1)
    })

    it("決済の失敗と支払いの知らせが逆の順に届いても、最後は Stripe の今の状態（更新した後の active）になる", async () => {
      const user = await createCustomerUser()
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(FIRST_PERIOD))
      await postSubscriptionEvent("evt_created", "customer.subscription.created")

      /**
       * 更新の請求は一度失敗した後に支払われ、Stripe の今の状態は次の期間の active。知らせは支払い → 失敗の順に、
       * 請求の期間の終わりの後（更新の余裕の中）に届く
       */
      vi.setSystemTime(new Date("2027-01-01T12:00:00.000Z"))
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(SECOND_PERIOD))
      const paid = await postSubscriptionEvent("evt_paid", "invoice.paid")
      const failed = await postSubscriptionEvent("evt_failed", "invoice.payment_failed")

      expect([paid.status, failed.status]).toEqual([200, 200])
      expect(retrieveSubscription).toHaveBeenLastCalledWith("sub_test")
      const [subscription] = await testDb.select().from(userSubscriptions).where(eq(userSubscriptions.userId, user.id))
      expect(subscription).toMatchObject({ endsAt: SECOND_PERIOD.currentPeriodEnd, startsAt: SECOND_PERIOD.currentPeriodStart, status: "active" })
      expect(await listPlanChanges(user.id)).toEqual([
        expect.objectContaining({ endsAt: addRenewalGrace(FIRST_PERIOD.currentPeriodEnd), fromPlan: "free", toPlan: "pro" }),
        expect.objectContaining({ endsAt: addRenewalGrace(SECOND_PERIOD.currentPeriodEnd), fromPlan: "pro", reason: "invoice.paid", toPlan: "pro" }),
      ])
    })

    it("体験のある購読を受けたら、体験を使ったことを覚える", async () => {
      const user = await createCustomerUser()
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({
        ...FIRST_PERIOD,
        status: "trialing",
        trialEnd: FIRST_PERIOD.currentPeriodEnd,
        trialStart: FIRST_PERIOD.currentPeriodStart,
      }))

      const res = await postSubscriptionEvent("evt_trial", "customer.subscription.created")

      expect(res.status).toBe(200)
      const [customer] = await testDb.select().from(stripeCustomers).where(eq(stripeCustomers.userId, user.id))
      expect(customer.trialUsedAt).toEqual(new Date("2026-12-10T00:00:00.000Z"))
    })

    it("削除したユーザー（顧客が無い）の知らせは、200 で何も書き換えない。購読が終わっていれば warn を出さない", async () => {
      const user = await createCustomerUser()
      await testDb.delete(users).where(eq(users.id, user.id))
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...FIRST_PERIOD, status: "canceled" }))
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const res = await postSubscriptionEvent("evt_after_delete", "customer.subscription.deleted")

      expect(res.status).toBe(200)
      expect(warn).not.toHaveBeenCalled()
      expect(await testDb.$count(userSubscriptions)).toBe(0)
      expect(await testDb.$count(stripeWebhookEvents, eq(stripeWebhookEvents.eventId, "evt_after_delete"))).toBe(1)
    })

    it("顧客が無いのに支払いの続いている購読の知らせは、200 で何も書き換えず、warn を出す（請求だけが続くのに気づくため）", async () => {
      retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(FIRST_PERIOD))
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const res = await postSubscriptionEvent("evt_orphan", "invoice.paid")

      expect(res.status).toBe(200)
      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ subscriptionId: "sub_test", subscriptionStatus: "active" }))
      expect(await testDb.$count(userSubscriptions)).toBe(0)
    })

    it("購読を書き換えないイベントの種類は、200 で何もしない", async () => {
      const { payload, signature } = buildSignedStripeEvent({ id: "evt_charge", object: { id: "ch_1", object: "charge" }, type: "charge.succeeded" })

      const res = await request(app).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "application/json").set("stripe-signature", signature).send(payload)

      expect(res.status).toBe(200)
      expect(retrieveSubscription).not.toHaveBeenCalled()
      expect(await testDb.$count(stripeWebhookEvents)).toBe(0)
    })
  })

  describe("異常系", () => {
    it("署名が無ければ 400 で、何も書き換えない", async () => {
      await createCustomerUser()
      const { payload } = buildSignedStripeEvent({ id: "evt_unsigned", object: { id: "sub_test", customer: "cus_test" }, type: "customer.subscription.created" })

      const res = await request(app).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "application/json").send(payload)

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
      expect(retrieveSubscription).not.toHaveBeenCalled()
      expect(await testDb.$count(stripeWebhookEvents)).toBe(0)
    })

    it("署名が body と合わなければ 400 で、何も書き換えない", async () => {
      await createCustomerUser()
      const { signature } = buildSignedStripeEvent({ id: "evt_signed", object: { id: "sub_test", customer: "cus_test" }, type: "customer.subscription.created" })
      const { payload: tampered } = buildSignedStripeEvent({ id: "evt_tampered", object: { id: "sub_test", customer: "cus_test" }, type: "customer.subscription.created" })

      const res = await request(app).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "application/json").set("stripe-signature", signature).send(tampered)

      expect(res.status).toBe(400)
      expect(await testDb.$count(userSubscriptions)).toBe(0)
      expect(await testDb.$count(stripeWebhookEvents)).toBe(0)
    })

    it("JSON でない body は 400", async () => {
      const res = await request(app).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "text/plain").set("stripe-signature", "t=1,v1=x").send("hello")

      expect(res.status).toBe(400)
    })

    it("決済をつないでいない環境では 503", async () => {
      const { payload, signature } = buildSignedStripeEvent({ id: "evt_disabled", object: { id: "sub_test", customer: "cus_test" }, type: "customer.subscription.created" })

      const res = await request(buildWebhookApp(null)).post(STRIPE_WEBHOOK_PATH).set("Content-Type", "application/json").set("stripe-signature", signature).send(payload)

      expect(res.status).toBe(503)
    })

    it("Stripe から読めなければ 500 で、処理済みにしない（再送で処理し直せる）", async () => {
      const user = await createCustomerUser()
      retrieveSubscription.mockRejectedValue(new Error("Stripe is unavailable"))

      const res = await postSubscriptionEvent("evt_retry", "customer.subscription.created")

      expect(res.status).toBe(500)
      expect(await testDb.$count(stripeWebhookEvents, eq(stripeWebhookEvents.eventId, "evt_retry"))).toBe(0)
      expect(await testDb.$count(userSubscriptions, eq(userSubscriptions.userId, user.id))).toBe(0)
    })
  })
})
