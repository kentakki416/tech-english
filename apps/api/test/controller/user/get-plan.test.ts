import request from "supertest"

import { stripeCustomers, userSubscriptions } from "@repo/db"
import { PLAN_LIMITS } from "@repo/domain"

import { UserGetPlanController } from "../../../src/controller/user/get-plan"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleStripeCustomerRepository } from "../../../src/repository/drizzle/stripe-customer-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { userRouter } from "../../../src/routes/user-router"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const PROMO_PRO_UNTIL = new Date("2099-01-31T00:00:00.000Z")

/**
 * 終わりの知らせを確かめる全員 Pro の期間の終わりと、その 14 日前・15 日前
 */
const ENDING_PROMO_PRO_UNTIL = new Date("2027-01-31T15:00:00.000Z")
const FOURTEEN_DAYS_BEFORE_PROMO_END = new Date("2027-01-17T15:00:00.000Z")
const FIFTEEN_DAYS_BEFORE_PROMO_END = new Date("2027-01-16T15:00:00.000Z")

/**
 * プランの取得の API だけを登録した、決済をつないだテスト用の app を作る。全員 Pro の期間の終わりを promoProUntil にする
 */
const buildPlanApp = (promoProUntil: Date | null) => {
  const app = createTestApp()
  app.use(
    "/api/user",
    userRouter({
      getPlan: new UserGetPlanController(
        {
          readingAttemptRepository: new DrizzleReadingAttemptRepository(testDb),
          stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb),
          userRepository: new DrizzleUserRepository(testDb),
          userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
        },
        { isBillingEnabled: true, promoProUntil },
      ),
    }),
  )
  attachUnhandledExceptionHandler(app)
  return app
}

const app = buildPlanApp(null)

/**
 * 全員 Pro の期間の中で動いている api
 */
const promoApp = buildPlanApp(PROMO_PRO_UNTIL)

/**
 * 全員 Pro の期間が 2027-01-31T15:00Z に終わる api
 */
const endingPromoApp = buildPlanApp(ENDING_PROMO_PRO_UNTIL)

const FREE_ENTITLEMENTS = {
  can_change_playback_rate: false,
  can_follow_highlight: false,
  can_play_by_paragraph: false,
  can_practice_all_grammar_chapters: false,
  can_see_detailed_analytics: false,
  daily_new_passage_limit: PLAN_LIMITS.dailyNewPassages,
  should_show_ads: true,
  vocabulary_card_limit: PLAN_LIMITS.vocabularyCards,
  vocabulary_daily_review_limit: PLAN_LIMITS.vocabularyDailyReviews,
}

const PRO_ENTITLEMENTS = {
  can_change_playback_rate: true,
  can_follow_highlight: true,
  can_play_by_paragraph: true,
  can_practice_all_grammar_chapters: true,
  can_see_detailed_analytics: true,
  daily_new_passage_limit: null,
  should_show_ads: false,
  vocabulary_card_limit: null,
  vocabulary_daily_review_limit: null,
}

/**
 * 申し込みを始められ、年額の体験も使える状態
 */
const CHECKOUT_AVAILABLE = { block_reason: null, can_start: true, is_yearly_trial_available: true, promo_ends_at: null }

/**
 * 今のプランに依らず同じ、すべてのプランとできること
 */
const ALL_PLANS = [
  { entitlements: FREE_ENTITLEMENTS, plan: "free" },
  { entitlements: PRO_ENTITLEMENTS, plan: "pro" },
]

beforeEach(async () => {
  await cleanupTestData()
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/plan", () => {
  describe("正常系", () => {
    it("行が無いユーザーは Free で、上限と広告ありを返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: CHECKOUT_AVAILABLE,
        ends_at: null,
        entitlements: FREE_ENTITLEMENTS,
        is_promo_pro: false,
        plan: "free",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: null,
        usage: { daily_new_passages: { limit: PLAN_LIMITS.dailyNewPassages, used: 0 } },
      })
    })

    it("期限つきの Pro の行があるユーザーは Pro で、ends_at を ISO 8601 で返し、手で付けた Pro の間は申し込みを始められない（ほかのユーザーの行は見ない）", async () => {
      const { token, user } = await createTestUser({ email: "pro@example.com" })
      const { user: otherUser } = await createTestUser({ email: "other@example.com" })
      await testDb.insert(userSubscriptions).values([
        { endsAt: new Date("2099-01-31T00:00:00.000Z"), plan: "pro", source: "manual", startsAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id },
        { plan: "pro", source: "manual", startsAt: new Date("2026-12-01T00:00:00.000Z"), userId: otherUser.id },
      ])

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: { ...CHECKOUT_AVAILABLE, block_reason: "manual_pro", can_start: false },
        ends_at: "2099-01-31T00:00:00.000Z",
        entitlements: PRO_ENTITLEMENTS,
        is_promo_pro: false,
        plan: "pro",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: null,
        usage: { daily_new_passages: { limit: null, used: 0 } },
      })
    })

    it("今日始めた新しい問題を usage.daily_new_passages.used に入れる（前の日に始めた問題は入れない）", async () => {
      // 挑戦を入れてからリクエストまでの間に日付が変わらないよう、今の時刻を東京の 2026-12-04 12:00 に止める（Date だけを止め、タイマーは動かす）
      vi.useFakeTimers({ now: new Date("2026-12-04T03:00:00.000Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      const fresh = await insertGeneratedPassage({ status: "published" })
      const startedBefore = await insertGeneratedPassage({ status: "published" })
      await insertReadingAttempt(fresh.passage.id, { startedAt: new Date("2026-12-04T01:00:00.000Z"), userId: user.id })
      await insertReadingAttempt(startedBefore.passage.id, { startedAt: new Date("2026-12-03T14:59:59.999Z"), userId: user.id })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: CHECKOUT_AVAILABLE,
        ends_at: null,
        entitlements: FREE_ENTITLEMENTS,
        is_promo_pro: false,
        plan: "free",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: null,
        usage: { daily_new_passages: { limit: PLAN_LIMITS.dailyNewPassages, used: 1 } },
      })
    })

    it("期限を過ぎた行は Free を返す", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({
        endsAt: new Date("2026-11-30T00:00:00.000Z"),
        plan: "pro",
        source: "manual",
        startsAt: new Date("2026-11-01T00:00:00.000Z"),
        userId: user.id,
      })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: CHECKOUT_AVAILABLE,
        ends_at: null,
        entitlements: FREE_ENTITLEMENTS,
        is_promo_pro: false,
        plan: "free",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: null,
        usage: { daily_new_passages: { limit: PLAN_LIMITS.dailyNewPassages, used: 0 } },
      })
    })

    it("全員 Pro の期間の中なら、行が無くても Pro で期間の終わりを返し、全員 Pro の期間だけで Pro とする", async () => {
      const { token } = await createTestUser()

      const res = await request(promoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: { block_reason: "promo_period", can_start: false, is_yearly_trial_available: true, promo_ends_at: PROMO_PRO_UNTIL.toISOString() },
        ends_at: PROMO_PRO_UNTIL.toISOString(),
        entitlements: PRO_ENTITLEMENTS,
        is_promo_pro: true,
        plan: "pro",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: null,
        usage: { daily_new_passages: { limit: null, used: 0 } },
      })
    })
  })

  describe("正常系（全員 Pro の期間だけで Pro か）", () => {
    it("全員 Pro の期間の中でも、手で付けた期限なしの Pro の行があれば、全員 Pro の期間だけで Pro とせず、申し込めない理由は manual_pro", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id })

      const res = await request(promoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        checkout: { block_reason: "manual_pro", can_start: false, promo_ends_at: PROMO_PRO_UNTIL.toISOString() },
        ends_at: null,
        is_promo_pro: false,
        plan: "pro",
      })
    })

    it("全員 Pro の期間の中で、期限を過ぎた行しか無ければ、全員 Pro の期間だけで Pro とする", async () => {
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({
        endsAt: new Date("2026-11-30T00:00:00.000Z"),
        plan: "pro",
        source: "manual",
        startsAt: new Date("2026-11-01T00:00:00.000Z"),
        userId: user.id,
      })

      const res = await request(promoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ ends_at: PROMO_PRO_UNTIL.toISOString(), is_promo_pro: true, plan: "pro" })
    })
  })

  describe("正常系（全員 Pro の期間の終わりの知らせ）", () => {
    it("全員 Pro の期間だけで Pro の人には、期間が終わる 14 日前から知らせを出す", async () => {
      vi.useFakeTimers({ now: FOURTEEN_DAYS_BEFORE_PROMO_END, toFake: ["Date"] })
      const { token } = await createTestUser()

      const res = await request(endingPromoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ ends_at: ENDING_PROMO_PRO_UNTIL.toISOString(), is_promo_pro: true, plan: "pro", should_show_promo_ending_notice: true })
    })

    it("期間が終わる 15 日前は、全員 Pro の期間だけで Pro の人にも知らせを出さない", async () => {
      vi.useFakeTimers({ now: FIFTEEN_DAYS_BEFORE_PROMO_END, toFake: ["Date"] })
      const { token } = await createTestUser()

      const res = await request(endingPromoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_promo_pro: true, plan: "pro", should_show_promo_ending_notice: false })
    })

    it("期間が終わる 14 日前からでも、手で付けた期限なしの Pro の人には知らせを出さない", async () => {
      vi.useFakeTimers({ now: FOURTEEN_DAYS_BEFORE_PROMO_END, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id })

      const res = await request(endingPromoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_promo_pro: false, plan: "pro", should_show_promo_ending_notice: false })
    })

    it("期間が終わる 14 日前からでも、決済の購読が active の人には知らせを出さない", async () => {
      vi.useFakeTimers({ now: FOURTEEN_DAYS_BEFORE_PROMO_END, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({
        billingInterval: "month",
        cancelAtPeriodEnd: false,
        endsAt: new Date("2027-02-10T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2027-01-10T00:00:00.000Z"),
        status: "active",
        stripeSubscriptionId: "sub_plan",
        userId: user.id,
      })

      const res = await request(endingPromoApp).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_promo_pro: false, plan: "pro", should_show_promo_ending_notice: false })
    })
  })

  describe("正常系（無料体験の終わりの知らせ）", () => {
    /**
     * userId のユーザーに、2026-12-08T00:00Z に体験が終わる年額の決済の購読の行を足す。解約の予約は cancelAtPeriodEnd
     */
    const insertTrialingSubscription = async (userId: number, { cancelAtPeriodEnd }: { cancelAtPeriodEnd: boolean }) => {
      await testDb.insert(userSubscriptions).values({
        billingInterval: "year",
        cancelAtPeriodEnd,
        endsAt: new Date("2026-12-08T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        status: "trialing",
        stripeSubscriptionId: "sub_trial",
        trialEndsAt: new Date("2026-12-08T00:00:00.000Z"),
        userId,
      })
    }

    it("体験の終わる 3 日前ちょうどから、無料体験の終わりの知らせを出す", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-05T00:00:00.000Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await insertTrialingSubscription(user.id, { cancelAtPeriodEnd: false })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ plan: "pro", should_show_trial_ending_notice: true })
    })

    it("体験の終わる 3 日前の 1 ミリ秒前は、知らせを出さない", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-04T23:59:59.999Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await insertTrialingSubscription(user.id, { cancelAtPeriodEnd: false })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ plan: "pro", should_show_trial_ending_notice: false })
    })

    it("体験の途中で解約を予約した人には、体験の終わる 3 日前からでも知らせを出さない", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-05T00:00:00.000Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await insertTrialingSubscription(user.id, { cancelAtPeriodEnd: true })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ plan: "free", should_show_trial_ending_notice: false })
    })
  })

  describe("正常系（決済の購読）", () => {
    it("決済の購読があれば、状態・支払いの期間の単位・請求の期間の終わり・体験の終わり・解約の予約を返し、申し込みは始められない。体験を使っていれば体験は使えない", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-04T03:00:00.000Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await testDb.insert(stripeCustomers).values({ stripeCustomerId: "cus_plan", trialUsedAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id })
      await testDb.insert(userSubscriptions).values({
        billingInterval: "year",
        cancelAtPeriodEnd: false,
        endsAt: new Date("2026-12-08T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        status: "trialing",
        stripeSubscriptionId: "sub_plan",
        trialEndsAt: new Date("2026-12-08T00:00:00.000Z"),
        userId: user.id,
      })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        checkout: { block_reason: "subscription_ongoing", can_start: false, is_yearly_trial_available: false, promo_ends_at: null },
        ends_at: "2026-12-09T00:00:00.000Z",
        entitlements: PRO_ENTITLEMENTS,
        is_promo_pro: false,
        plan: "pro",
        plans: ALL_PLANS,
        should_show_promo_ending_notice: false,
        should_show_trial_ending_notice: false,
        subscription: {
          cancel_at_period_end: false,
          current_period_ends_at: "2026-12-08T00:00:00.000Z",
          interval: "year",
          status: "trialing",
          trial_ends_at: "2026-12-08T00:00:00.000Z",
        },
        usage: { daily_new_passages: { limit: null, used: 0 } },
      })
    })

    it("体験の途中で解約を予約した購読は、体験の終わりの前でも Free を返す", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-04T03:00:00.000Z"), toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({
        billingInterval: "year",
        cancelAtPeriodEnd: true,
        endsAt: new Date("2026-12-08T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        status: "trialing",
        stripeSubscriptionId: "sub_plan",
        trialEndsAt: new Date("2026-12-08T00:00:00.000Z"),
        userId: user.id,
      })

      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ ends_at: null, plan: "free", subscription: { cancel_at_period_end: true, status: "trialing" } })
    })
  })

  describe("異常系", () => {
    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/plan")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/plan").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
