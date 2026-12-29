import request from "supertest"

import { addDaysToDate, getWeekRange } from "@repo/domain"

import { UserProgressController } from "../../../src/controller/user/progress"
import { generateAccessToken } from "../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertGrammarProgress } from "../../fixture/grammar-progress"
import { insertPathCompletion } from "../../fixture/learning-path"
import { createSubmittedAttempt, insertUserGoal } from "../../fixture/learning-record"
import { insertGeneratedPassage } from "../../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

/**
 * 下書きの章も見せ、alpha（Free）・beta（Free）・gamma（Pro）の 3 ユニットにする。全員 Pro の期間は無い
 */
app.use(
  "/api/user",
  userRouter({
    progress: new UserProgressController(
      {
        grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: true }),
        grammarProgressRepository: new DrizzleGrammarProgressRepository(testDb),
        learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
        userGoalRepository: new DrizzleUserGoalRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
        vocabularyRepository: new DrizzleVocabularyRepository(testDb),
      },
      { promoProUntil: null },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

const EVERY_WEEKDAY = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/progress", () => {
  describe("正常系", () => {
    it("200 で直近 12 週の XP・4 機能の到達度・予定から求めた見通しを返す", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const weekStart = getWeekRange(today).start
      const { passage, questions } = await insertGeneratedPassage({ difficulty: 1, publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published" })
      /**
       * 今日に初めて解く（10 + 5 × 2 = 20）
       */
      await createSubmittedAttempt({ correctness: [true, true, false], passageId: passage.id, questionIds: questions.map((question) => question.id), studyDate: today, userId: user.id })
      /**
       * 先週の日曜に単語帳で 1 枚（1）
       */
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { studyDate: addDaysToDate(weekStart, -1) })
      /**
       * 今週の月曜 00:00（Asia/Tokyo）に alpha の節 2 つ（5 × 2）と章末テストを終え、パスの alpha のユニットも埋める（20）
       */
      const mondayStart = new Date(`${weekStart}T00:00:00.000+09:00`)
      for (const sectionKey of ["alpha.one", "alpha.two", "alpha.test"]) {
        await insertGrammarProgress(user.id, { completedActivityId: 1, completedAt: mondayStart, completedStudyDate: weekStart, correctCount: 0, sectionKey })
      }
      await insertPathCompletion(user.id, { completedAt: mondayStart, tileKey: "alpha.one", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: mondayStart, tileKey: "alpha.two", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: mondayStart, tileKey: "alpha.test", tileKind: "grammar_test" })
      await insertUserGoal(user.id, { dailyMinutes: 10, studyWeekdays: [...EVERY_WEEKDAY], targetDate: addDaysToDate(today, 2) })

      const res = await request(app).get("/api/user/progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        /**
         * beta の残り 19 分を毎日 10 分で、明日から 2 日。gamma は Free では鍵なので飛ばす
         */
        forecast: {
          daily_minutes: 10,
          locked_unit_count: 1,
          target_date: addDaysToDate(today, 2),
          target_unit_number: 2,
          units: [{ completion_date: addDaysToDate(today, 2), title: expect.any(String), unit_number: 2 }],
        },
        mastery: {
          grammar: { chapter_count: 3, completed_chapter_count: 1 },
          path: { completed_unit_count: 1, current_unit_number: 2, has_started: true, unit_states: ["completed", "current", "locked"] },
          reading: {
            accuracy_percent: 67,
            by_difficulty: [
              { accuracy_percent: 67, correct_count: 2, difficulty: 1, passage_count: 1, question_count: 3 },
              { accuracy_percent: null, correct_count: 0, difficulty: 2, passage_count: 0, question_count: 0 },
              { accuracy_percent: null, correct_count: 0, difficulty: 3, passage_count: 0, question_count: 0 },
            ],
            correct_count: 2,
            passage_count: 1,
            question_count: 3,
          },
          vocabulary: { mastered_count: 0 },
        },
        today,
        xp_weeks: expect.any(Array),
      })
      expect(res.body.xp_weeks).toHaveLength(12)
      expect(res.body.xp_weeks.slice(-2)).toEqual([
        { end: addDaysToDate(weekStart, -1), start: addDaysToDate(weekStart, -7), xp: 1 },
        { end: getWeekRange(today).end, start: weekStart, xp: 20 + 5 * 2 + 20 },
      ])
    })

    it("学習の記録も目標も無ければ、XP は 12 週とも 0・到達度は 0・見通しは null で 200", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/user/progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.forecast).toBeNull()
      expect(res.body.xp_weeks.map((week: { xp: number }) => week.xp)).toEqual(Array.from({ length: 12 }, () => 0))
      expect(res.body.mastery).toEqual({
        grammar: { chapter_count: 3, completed_chapter_count: 0 },
        path: { completed_unit_count: 0, current_unit_number: 1, has_started: false, unit_states: ["current", "upcoming", "locked"] },
        reading: {
          accuracy_percent: null,
          by_difficulty: [1, 2, 3].map((difficulty) => ({ accuracy_percent: null, correct_count: 0, difficulty, passage_count: 0, question_count: 0 })),
          correct_count: 0,
          passage_count: 0,
          question_count: 0,
        },
        vocabulary: { mastered_count: 0 },
      })
    })
  })

  describe("異常系", () => {
    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/progress")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/progress").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
