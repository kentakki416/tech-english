import request from "supertest"

import { authAccounts } from "@repo/db"
import { PLAN_LIMITS } from "@repo/domain"

import { AdminUserAttemptsController } from "../../../../src/controller/admin/user/attempts"
import { AdminUserCalendarController } from "../../../../src/controller/admin/user/calendar"
import { AdminUserDetailController } from "../../../../src/controller/admin/user/detail"
import { AdminUserListController } from "../../../../src/controller/admin/user/list"
import { UserStatsController } from "../../../../src/controller/user/stats"
import { generateAccessToken } from "../../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../../src/repository/content/grammar-content-repository"
import { DrizzleAuthAccountRepository } from "../../../../src/repository/drizzle/auth-account-repository"
import { DrizzleGrammarProgressRepository } from "../../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleUserGoalRepository } from "../../../../src/repository/drizzle/user-goal-repository"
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
const userRepository = new DrizzleUserRepository(testDb)
const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)
const vocabularyRepository = new DrizzleVocabularyRepository(testDb)
const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(testDb)

const app = createTestApp()

mountAdminApi(
  app,
  adminRouter({
    user: {
      attempts: new AdminUserAttemptsController(learningRecordRepository, userRepository),
      calendar: new AdminUserCalendarController(learningRecordRepository, userGoalRepository, userRepository),
      detail: new AdminUserDetailController(
        authAccountRepository,
        grammarContentRepository,
        grammarProgressRepository,
        learningRecordRepository,
        streakRescueRepository,
        userGoalRepository,
        userRepository,
        vocabularyRepository,
        userSubscriptionRepository,
        weeklyMissionRepository,
        null,
      ),
      list: new AdminUserListController(userRepository),
    },
  }),
)
attachUnhandledExceptionHandler(app)

let adminToken: string

/**
 * 比べる相手のマイページの API（GET /api/user/stats）
 */
const userApp = createTestApp()
userApp.use("/api/user", userRouter({
  stats: new UserStatsController(
    grammarContentRepository,
    grammarProgressRepository,
    learningRecordRepository,
    streakRescueRepository,
    userGoalRepository,
    userRepository,
    userSubscriptionRepository,
    weeklyMissionRepository,
    null,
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
      expect(res.body.stats.xp).toEqual({ this_week: expect.any(Number), total: 25 })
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
