import request from "supertest"

import { userSubscriptions } from "@repo/db"
import { buildDetailedAnalyticsSample, getWeekRange, listRecentWeeks } from "@repo/domain"

import { UserAnalyticsController } from "../../../src/controller/user/analytics"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { userRouter } from "../../../src/routes/user-router"
import { createSubmittedAttempt } from "../../fixture/learning-record"
import { insertGeneratedPassage } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

/**
 * 全員 Pro の期間は無い
 */
app.use(
  "/api/user",
  userRouter({
    analytics: new UserAnalyticsController(
      {
        learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
      },
      { promoProUntil: null },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

/**
 * 今日に、react のタグのソースの問題（60 語・設問は要旨・詳細・語義の順）を 60 秒で解き、詳細の設問だけを間違えたユーザーを作る。
 * isPro なら期限なしの Pro の契約を付ける
 */
const setupLearner = async ({ isPro }: { isPro: boolean }) => {
  const { token, user } = await createTestUser()
  if (isPro) await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-01-01T00:00:00.000Z"), userId: user.id })
  const today = formatToday("Asia/Tokyo")
  const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published", wordCount: 60 })
  const attempt = await createSubmittedAttempt({
    correctness: [true, false, true],
    elapsedSeconds: 60,
    passageId: passage.id,
    questionIds: questions.map((question) => question.id),
    studyDate: today,
    userId: user.id,
  })
  return { attempt, passage, questions, today, token }
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/analytics", () => {
  describe("正常系", () => {
    it("Pro なら 200 で、本人の技術タグ別の正答率・直近 12 週の読む速さ・間違えたままの設問を返す", async () => {
      const { attempt, passage, questions, today, token } = await setupLearner({ isPro: true })

      const res = await request(app).get("/api/user/analytics").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        can_see_detailed_analytics: true,
        missed_question_count: 1,
        missed_questions: [{
          attempt_id: attempt.id,
          is_passage_published: true,
          passage_id: passage.id,
          passage_title: passage.title,
          prompt: questions[1].prompt,
          question_id: questions[1].id,
          question_type: "detail",
          study_date: today,
        }],
        reading_speed_weeks: expect.any(Array),
        tag_accuracy: [{ accuracy_percent: 67, correct_count: 2, question_count: 3, tag_id: expect.any(Number), tag_name: "react" }],
        weakest_tag_id: null,
      })
      expect(res.body.reading_speed_weeks).toHaveLength(12)
      expect(res.body.reading_speed_weeks.at(-1)).toEqual({ end: getWeekRange(today).end, start: getWeekRange(today).start, words_per_minute: 60 })
      expect(res.body.reading_speed_weeks.slice(0, -1).every((week: { words_per_minute: number | null }) => week.words_per_minute === null)).toBe(true)
    })

    it("Free なら 200 で、本人の記録ではなく見本を返す", async () => {
      const { today, token } = await setupLearner({ isPro: false })
      const sample = buildDetailedAnalyticsSample({ today, weeks: listRecentWeeks(today, 12) })

      const res = await request(app).get("/api/user/analytics").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.can_see_detailed_analytics).toBe(false)
      expect(res.body.missed_question_count).toBe(sample.missedQuestionCount)
      expect(res.body.missed_questions.map((item: { passage_title: string }) => item.passage_title)).toEqual(sample.missedQuestions.map((item) => item.passageTitle))
      expect(res.body.tag_accuracy.map((item: { tag_name: string }) => item.tag_name)).toEqual(sample.tagAccuracy.map((item) => item.tag.name))
      expect(res.body.reading_speed_weeks.map((week: { words_per_minute: number | null }) => week.words_per_minute)).toEqual(sample.readingSpeedWeeks.map((week) => week.wordsPerMinute))
    })
  })

  describe("異常系", () => {
    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/analytics")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/analytics").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
