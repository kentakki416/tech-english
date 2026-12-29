import request from "supertest"

import { authAccounts, userPlanChanges, userSubscriptions } from "@repo/db"
import { PLAN_LIMITS, SUBSCRIPTION_RENEWAL_GRACE_DAYS } from "@repo/domain"

import { AdminUserAttemptsController } from "../../../../src/controller/admin/user/attempts"
import { AdminUserCalendarController } from "../../../../src/controller/admin/user/calendar"
import { AdminUserDetailController } from "../../../../src/controller/admin/user/detail"
import { AdminUserListController } from "../../../../src/controller/admin/user/list"
import { UserGetPlanController } from "../../../../src/controller/user/get-plan"
import { UserStatsController } from "../../../../src/controller/user/stats"
import { generateAccessToken } from "../../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../../src/repository/content/grammar-content-repository"
import { DrizzleAuthAccountRepository } from "../../../../src/repository/drizzle/auth-account-repository"
import { DrizzleGrammarProgressRepository } from "../../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../../src/repository/drizzle/learning-record-repository"
import { DrizzleReadingAttemptRepository } from "../../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleStreakRescueRepository } from "../../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleStripeCustomerRepository } from "../../../../src/repository/drizzle/stripe-customer-repository"
import { DrizzleUserGoalRepository } from "../../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserPlanChangeRepository } from "../../../../src/repository/drizzle/user-plan-change-repository"
import { DrizzleUserRepository } from "../../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleVocabularyRepository } from "../../../../src/repository/drizzle/vocabulary-repository"
import { DrizzleWeeklyMissionRepository } from "../../../../src/repository/drizzle/weekly-mission-repository"
import { adminRouter, mountAdminApi } from "../../../../src/routes/admin-router"
import { userRouter } from "../../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../../fixture/grammar-catalog"
import { createSubmittedAttempt } from "../../../fixture/learning-record"
import { insertAttemptUser, insertGeneratedPassage } from "../../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestAdmin, createTestApp } from "../../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../../setup"

const authAccountRepository = new DrizzleAuthAccountRepository(testDb)
const grammarContentRepository = new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false })
const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
const userGoalRepository = new DrizzleUserGoalRepository(testDb)
const userPlanChangeRepository = new DrizzleUserPlanChangeRepository(testDb)
const userRepository = new DrizzleUserRepository(testDb)
const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)
const vocabularyRepository = new DrizzleVocabularyRepository(testDb)
const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(testDb)

const DAY_MS = 24 * 60 * 60 * 1000

const app = createTestApp()

mountAdminApi(
  app,
  adminRouter({
    user: {
      attempts: new AdminUserAttemptsController({ learningRecordRepository, userRepository }),
      calendar: new AdminUserCalendarController({ learningRecordRepository, userGoalRepository, userRepository }),
      detail: new AdminUserDetailController(
        {
          authAccountRepository,
          grammarContentRepository,
          grammarProgressRepository,
          learningRecordRepository,
          streakRescueRepository,
          userGoalRepository,
          userPlanChangeRepository,
          userRepository,
          userSubscriptionRepository,
          vocabularyRepository,
          weeklyMissionRepository,
        },
        { promoProUntil: null },
      ),
      list: new AdminUserListController({ userRepository }),
    },
  }),
)
attachUnhandledExceptionHandler(app)

let adminToken: string

/**
 * 比べる相手のマイページの API（GET /api/user/stats・GET /api/user/plan）
 */
const userApp = createTestApp()
userApp.use("/api/user", userRouter({
  getPlan: new UserGetPlanController(
    {
      readingAttemptRepository: new DrizzleReadingAttemptRepository(testDb),
      stripeCustomerRepository: new DrizzleStripeCustomerRepository(testDb),
      userRepository,
      userSubscriptionRepository,
    },
    { isBillingEnabled: true, promoProUntil: null },
  ),
  stats: new UserStatsController(
    {
      grammarContentRepository,
      grammarProgressRepository,
      learningRecordRepository,
      streakRescueRepository,
      userGoalRepository,
      userRepository,
      userSubscriptionRepository,
      weeklyMissionRepository,
    },
    { promoProUntil: null },
  ),
}))
attachUnhandledExceptionHandler(userApp)

/**
 * GitHub でログインしたユーザーを入れ、公開中の問題 1 つを 2026-10-12 に提出した挑戦を足して、ユーザーの行を返す
 */
const insertLearner = async () => {
  const user = await insertAttemptUser()
  await testDb.insert(authAccounts).values({ provider: "github", providerAccountId: `gh-${user.id}`, userId: user.id })
  const generated = await insertGeneratedPassage({ status: "published" })
  await createSubmittedAttempt({
    passageId: generated.passage.id,
    questionIds: generated.questions.map((question) => question.id),
    studyDate: "2026-10-12",
    userId: user.id,
  })
  return user
}

beforeEach(async () => {
  await cleanupTestData()
  adminToken = (await createTestAdmin()).token
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/admin/user", () => {
  describe("正常系", () => {
    it("ユーザーの一覧（解いた回数・最後に学習した日・ログイン方法つき）と全体の件数を返す", async () => {
      const user = await insertLearner()

      const res = await request(app).get("/api/admin/user").set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        limit: 50,
        page: 1,
        total: 1,
        users: [
          {
            id: user.id,
            avatar_url: null,
            email: user.email,
            last_studied_date: "2026-10-12",
            name: "Attempt User",
            providers: ["github"],
            solved_attempts: 1,
            created_at: expect.any(String),
          },
        ],
      })
    })
  })

  describe("異常系", () => {
    it("Authorization が無いと 401", async () => {
      const res = await request(app).get("/api/admin/user")

      expect(res.status).toBe(401)
    })

    it.each([["sort=name"], ["page=0"], ["page=10001"], ["limit=101"]])("%s は 400", async (query) => {
      const res = await request(app).get(`/api/admin/user?${query}`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(400)
    })
  })
})

describe("GET /api/admin/user/:id", () => {
  describe("正常系", () => {
    it("基本の情報と、マイページ（GET /api/user/stats）と同じ学習のまとめ、単語帳の数を返す", async () => {
      const user = await insertLearner()
      const [res, userStats] = await Promise.all([
        request(app).get(`/api/admin/user/${user.id}`).set("Authorization", `Bearer ${adminToken}`),
        request(userApp).get("/api/user/stats").set("Authorization", `Bearer ${generateAccessToken(user.id)}`),
      ])

      expect(res.status).toBe(200)
      expect(res.body.user).toEqual({
        id: user.id,
        avatar_url: null,
        email: user.email,
        last_studied_date: "2026-10-12",
        name: "Attempt User",
        providers: ["github"],
        timezone: "Asia/Tokyo",
        created_at: expect.any(String),
      })
      expect(res.body.stats).toEqual(userStats.body)
      /**
       * 2026-10-12 に初めての問題を 3 問正解で提出しただけなので、累計は 10 + 5 × 3。今週の XP はテストを流す日によって変わる
       */
      expect(res.body.stats.xp).toEqual({ level: { current: 2, progress_xp: 5, remaining_xp: 25 }, this_week: expect.any(Number), total: 25 })
      expect(res.body.vocabulary).toEqual({
        blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
        due_count: 0,
        learning_count: 0,
        mastered_count: 0,
        new_count: expect.any(Number),
        new_words_resume_tomorrow: false,
        next_due_date: null,
        today_new_count: expect.any(Number),
        today_review_count: 0,
        usage: {
          vocabulary_cards: { limit: PLAN_LIMITS.vocabularyCards, remaining: PLAN_LIMITS.vocabularyCards, used: 0 },
          vocabulary_daily_reviews: { limit: PLAN_LIMITS.vocabularyDailyReviews, remaining: PLAN_LIMITS.vocabularyDailyReviews, used: 0 },
        },
      })
    })
  })

  describe("正常系（プランと購読）", () => {
    it("購読の行も履歴も無いユーザーは Free で、決済の購読は null、履歴は空", async () => {
      const user = await insertAttemptUser()

      const res = await request(app).get(`/api/admin/user/${user.id}`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plan).toEqual({ ends_at: null, is_promo_pro: false, plan: "free", subscription: null })
      expect(res.body.plan_changes).toEqual([])
    })

    it("手で付けた Pro は、Pro と期限を返し、決済の購読は null。履歴はそのユーザーの行だけを新しい順に返す", async () => {
      const user = await insertAttemptUser()
      const otherUser = await insertAttemptUser()
      await testDb.insert(userSubscriptions).values({
        endsAt: new Date("2099-01-31T00:00:00.000Z"),
        note: "support",
        plan: "pro",
        source: "manual",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        userId: user.id,
      })
      await testDb.insert(userPlanChanges).values([
        { changedAt: new Date("2026-11-01T00:00:00.000Z"), endsAt: new Date("2026-11-30T00:00:00.000Z"), fromPlan: "free", reason: "trial", source: "manual", toPlan: "pro", userId: user.id },
        { changedAt: new Date("2026-12-01T00:00:00.000Z"), endsAt: new Date("2099-01-31T00:00:00.000Z"), fromPlan: "free", reason: "support", source: "manual", toPlan: "pro", userId: user.id },
        { changedAt: new Date("2026-12-02T00:00:00.000Z"), endsAt: null, fromPlan: "free", reason: "other", source: "manual", toPlan: "pro", userId: otherUser.id },
      ])

      const res = await request(app).get(`/api/admin/user/${user.id}`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.plan).toEqual({ ends_at: "2099-01-31T00:00:00.000Z", is_promo_pro: false, plan: "pro", subscription: null })
      expect(res.body.plan_changes).toEqual([
        {
          id: expect.any(Number),
          changed_at: "2026-12-01T00:00:00.000Z",
          ends_at: "2099-01-31T00:00:00.000Z",
          from_plan: "free",
          reason: "support",
          source: "manual",
          to_plan: "pro",
        },
        {
          id: expect.any(Number),
          changed_at: "2026-11-01T00:00:00.000Z",
          ends_at: "2026-11-30T00:00:00.000Z",
          from_plan: "free",
          reason: "trial",
          source: "manual",
          to_plan: "pro",
        },
      ])
    })

    it("更新を続ける決済の購読は、マイページ（GET /api/user/plan）と同じプランと購読を返し、Pro の期限は期間の終わりに更新の猶予を足した時刻。履歴は新しい順の 10 件まで", async () => {
      vi.useFakeTimers({ now: new Date("2026-12-04T03:00:00.000Z"), toFake: ["Date"] })
      const user = await insertAttemptUser()
      await testDb.insert(userSubscriptions).values({
        billingInterval: "month",
        cancelAtPeriodEnd: false,
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
        plan: "pro",
        source: "stripe",
        startsAt: new Date("2026-12-01T00:00:00.000Z"),
        status: "active",
        stripeSubscriptionId: "sub_admin",
        userId: user.id,
      })
      /**
       * 2026-11-20 から 1 日ずつの 11 行。新しい順の 10 件なので、最も古い 11-20 の行は返さない
       */
      await testDb.insert(userPlanChanges).values(Array.from({ length: 11 }, (_, index) => ({
        changedAt: new Date(Date.UTC(2026, 10, 20 + index)),
        endsAt: new Date("2027-01-01T00:00:00.000Z"),
        fromPlan: "free" as const,
        reason: `customer.subscription.updated.${index}`,
        source: "stripe" as const,
        toPlan: "pro" as const,
        userId: user.id,
      })))

      const [res, userPlan] = await Promise.all([
        request(app).get(`/api/admin/user/${user.id}`).set("Authorization", `Bearer ${adminToken}`),
        request(userApp).get("/api/user/plan").set("Authorization", `Bearer ${generateAccessToken(user.id)}`),
      ])

      expect(res.status).toBe(200)
      expect(res.body.plan).toEqual({
        ends_at: new Date(Date.parse("2027-01-01T00:00:00.000Z") + SUBSCRIPTION_RENEWAL_GRACE_DAYS * DAY_MS).toISOString(),
        is_promo_pro: false,
        plan: "pro",
        subscription: {
          cancel_at_period_end: false,
          current_period_ends_at: "2027-01-01T00:00:00.000Z",
          interval: "month",
          status: "active",
          trial_ends_at: null,
        },
      })
      expect(res.body.plan).toEqual({
        ends_at: userPlan.body.ends_at,
        is_promo_pro: userPlan.body.is_promo_pro,
        plan: userPlan.body.plan,
        subscription: userPlan.body.subscription,
      })
      expect(res.body.plan_changes.map((change: { changed_at: string }) => change.changed_at)).toEqual(
        Array.from({ length: 10 }, (_, index) => new Date(Date.UTC(2026, 10, 30 - index)).toISOString()),
      )
    })
  })

  describe("異常系", () => {
    it("存在しないユーザーは 404", async () => {
      const res = await request(app).get("/api/admin/user/999999").set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(404)
    })

    it.each([
      ["DB の integer の上限ちょうどは検証を通って 404", "2147483647", 404],
      ["上限を超えると 400", "2147483648", 400],
    ])("ID が %s", async (_label, id, status) => {
      const res = await request(app).get(`/api/admin/user/${id}`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(status)
    })
  })
})

describe("GET /api/admin/user/:id/calendar", () => {
  describe("正常系", () => {
    it("マイページと同じ形のカレンダーを返す", async () => {
      const user = await insertLearner()

      const res = await request(app).get(`/api/admin/user/${user.id}/calendar?from=2026-10-10&to=2026-10-12`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body.days.map((day: { attempt_count: number, date: string }) => [day.date, day.attempt_count])).toEqual([
        ["2026-10-10", 0],
        ["2026-10-11", 0],
        ["2026-10-12", 1],
      ])
    })
  })

  describe("異常系", () => {
    it("存在しないユーザーは 404（マイページの 401 にはしない）", async () => {
      const res = await request(app).get("/api/admin/user/999999/calendar").set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(404)
    })
  })
})

describe("GET /api/admin/user/:id/attempts", () => {
  describe("正常系", () => {
    it("マイページと同じ形の学習履歴を返す", async () => {
      const user = await insertLearner()

      const res = await request(app).get(`/api/admin/user/${user.id}/attempts?limit=5`).set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ attempts: [{ study_date: "2026-10-12" }], next_cursor: null })
    })
  })

  describe("異常系", () => {
    it("存在しないユーザーは 404（マイページの 401 にはしない）", async () => {
      const res = await request(app).get("/api/admin/user/999999/attempts").set("Authorization", `Bearer ${adminToken}`)

      expect(res.status).toBe(404)
    })
  })
})
