import request from "supertest"

import { eq, passages } from "@repo/db"
import { createEventTracker } from "@repo/events"

import { AttemptDetailController } from "../../../src/controller/attempt/detail"
import { AttemptInProgressListController } from "../../../src/controller/attempt/in-progress"
import { AttemptStartController } from "../../../src/controller/attempt/start"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { passageRouter } from "../../../src/routes/passage-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import {
  insertGeneratedPassage,
  insertPassage,
  insertPassageDocument,
  insertPassageSource,
  insertPublishedPassage,
  insertReadingAttempt,
  insertSubmittedAttempt,
} from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { createAttemptSubmitController } from "./submit-controller"

const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
const passageRepository = new DrizzlePassageRepository(testDb)
const readingAttemptRepository = new DrizzleReadingAttemptRepository(testDb)
const userRepository = new DrizzleUserRepository(testDb)

const app = createTestApp()

app.use(
  "/api/passage",
  passageRouter({
    start: new AttemptStartController(
      {
        passageRepository,
        readingAttemptRepository,
        userRepository,
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
      },
      { eventTracker: createEventTracker({ type: "none" }), promoProUntil: null },
    ),
  }),
)
app.use(
  "/api/attempt",
  attemptRouter({
    detail: new AttemptDetailController(
      {
        grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
        learningRecordRepository,
        passageRepository,
        readingAttemptRepository,
        streakRescueRepository,
        userRepository,
        weeklyMissionRepository: new DrizzleWeeklyMissionRepository(testDb),
      },
    ),
    inProgress: new AttemptInProgressListController({ readingAttemptRepository }),
    submit: createAttemptSubmitController(),
  }),
)
attachUnhandledExceptionHandler(app)

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 同じ取得文書に、公開中・公開中だが公開日時が無い（列がそろっていない）・下書きの 3 つの問題を入れて返す
 */
const insertPassages = async () => {
  const source = await insertPassageSource()
  const document = await insertPassageDocument(source.id)
  return {
    incomplete: await insertPassage(document.id, { publishedAt: null, status: "published", title: "Incomplete passage" }),
    published: await insertPublishedPassage(document.id, { title: "Published passage" }),
    unpublished: await insertPassage(document.id, { status: "draft", title: "Unpublished passage" }),
  }
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/attempt/in-progress", () => {
  describe("正常系", () => {
    it("自分の期限内の挑戦中を、問題の状態やほかの問題の壊れたデータに引きずられず、先に期限が切れる順に返す", async () => {
      const { incomplete, published, unpublished } = await insertPassages()
      const { token, user } = await createTestUser()
      const now = Date.now()
      const later = await insertReadingAttempt(published.id, { startedAt: new Date(now - 60 * 1000), userId: user.id })
      const earlier = await insertReadingAttempt(unpublished.id, { startedAt: new Date(now - DAY_MS + 60 * 1000), userId: user.id })
      const middle = await insertReadingAttempt(incomplete.id, { startedAt: new Date(now - 2 * 60 * 60 * 1000), userId: user.id })

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        attempts: [
          {
            id: earlier.id,
            expires_at: new Date(earlier.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: unpublished.id, title: "Unpublished passage" },
            question_count: 0,
            started_at: earlier.startedAt.toISOString(),
          },
          {
            id: middle.id,
            expires_at: new Date(middle.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: incomplete.id, title: "Incomplete passage" },
            question_count: 0,
            started_at: middle.startedAt.toISOString(),
          },
          {
            id: later.id,
            expires_at: new Date(later.startedAt.getTime() + DAY_MS).toISOString(),
            passage: { id: published.id, title: "Published passage" },
            question_count: 0,
            started_at: later.startedAt.toISOString(),
          },
        ],
        server_now: expect.any(String),
      })
    })

    it("非公開に戻された問題の挑戦中も返し、そこから挑戦の取得と提出まで進める（提出後は返さない）", async () => {
      const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })
      const { token } = await createTestUser()
      const started = await request(app).post(`/api/passage/${passage.id}/attempt`).set("Authorization", `Bearer ${token}`)
      await testDb.update(passages).set({ status: "draft" }).where(eq(passages.id, passage.id))

      const listed = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)
      const detail = await request(app).get(`/api/attempt/${started.body.id}`).set("Authorization", `Bearer ${token}`)
      const submitted = await request(app)
        .post(`/api/attempt/${started.body.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 60, answers: [], translated_block_count: 0, word_lookups: [] })
      const afterSubmit = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      const expectedPassage = { id: passage.id, difficulty: passage.difficulty, title: passage.title, word_count: passage.wordCount }
      expect(started.status).toBe(201)
      expect(started.body.passage).toEqual({ ...expectedPassage, is_published: true })
      expect(listed.body).toEqual({
        attempts: [
          {
            id: started.body.id,
            expires_at: started.body.expires_at,
            passage: { id: passage.id, title: passage.title },
            question_count: questions.length,
            started_at: started.body.started_at,
          },
        ],
        server_now: expect.any(String),
      })
      expect(detail.status).toBe(200)
      expect(detail.body).toMatchObject({ id: started.body.id, status: "in_progress" })
      expect(detail.body.passage).toEqual({ ...expectedPassage, is_published: false })
      expect(submitted.status).toBe(200)
      expect(submitted.body).toMatchObject({ id: started.body.id, status: "submitted" })
      expect(submitted.body.passage).toEqual({ ...expectedPassage, is_published: false })
      expect(afterSubmit.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })

    it("/:id と同じ router でも in-progress を挑戦の id として読まない（400 にしない）", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })

    it("期限の過ぎた挑戦中・提出済み・期限切れ・他人の挑戦中は返さない（境界値: 開始から 24 時間と 1 秒）", async () => {
      const { incomplete, published, unpublished } = await insertPassages()
      const { token, user } = await createTestUser()
      const { user: otherUser } = await createTestUser()
      await insertReadingAttempt(published.id, { startedAt: new Date(Date.now() - DAY_MS - 1000), userId: user.id })
      await insertSubmittedAttempt(unpublished.id, user.id, 3)
      await insertReadingAttempt(incomplete.id, { status: "expired", userId: user.id })
      await insertReadingAttempt(incomplete.id, { userId: otherUser.id })

      const res = await request(app).get("/api/attempt/in-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ attempts: [], server_now: expect.any(String) })
    })
  })

  describe("異常系", () => {
    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/attempt/in-progress")

      expect(res.status).toBe(401)
    })
  })
})
