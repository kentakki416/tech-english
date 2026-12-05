import request from "supertest"

import { eq, learningPathCompletions } from "@repo/db"

import { AttemptSubmitController } from "../../../src/controller/attempt/submit"
import { PathGetController } from "../../../src/controller/path/get"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { pathRouter } from "../../../src/routes/path-router"
import { insertPathCompletion } from "../../fixture/learning-path"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use("/api/path", pathRouter({ get: new PathGetController(new DrizzleLearningPathRepository(testDb)) }))
/**
 * 読解の提出でパスが変わらないことを確かめる
 */
app.use(
  "/api/attempt",
  attemptRouter({
    submit: new AttemptSubmitController(
      new DrizzleLearningRecordRepository(testDb),
      new DrizzlePassageRepository(testDb),
      new DrizzleReadingAttemptRepository(testDb),
      new DrizzleTransactionRunner(testDb),
      new DrizzleUserRepository(testDb),
    ),
  }),
)
attachUnhandledExceptionHandler(app)

const EMPTY_PATH = { current_tile_key: null, is_completed: false, pending_celebration_tile_keys: [], units: [] }

/**
 * 公開中の問題の挑戦中（開始から 10 分）を入れて提出する
 */
const submitNewAttempt = async (token: string, userId: number) => {
  const generated = await insertGeneratedPassage({ publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })
  const attempt = await insertReadingAttempt(generated.passage.id, { startedAt: new Date(Date.now() - 10 * 60 * 1000), userId })
  const res = await request(app)
    .post(`/api/attempt/${attempt.id}/submit`)
    .set("Authorization", `Bearer ${token}`)
    .send({ active_seconds: 60, answers: [], translated_block_count: 0, word_lookups: [] })
  expect(res.status).toBe(200)
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/path", () => {
  describe("正常系", () => {
    it("文法のユニットが無い間、新しいユーザーは空のパスで、全部完了とは言わない", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(EMPTY_PATH)
    })

    it("読解を提出しても、パスは空のままでマスの行も増えない", async () => {
      const { token, user } = await createTestUser()
      await submitNewAttempt(token, user.id)

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(EMPTY_PATH)
      expect(await testDb.$count(learningPathCompletions, eq(learningPathCompletions.userId, user.id))).toBe(0)
    })
  })

  describe("異常系", () => {
    it("今のユニットに無いキーの演出待ちの行は、マスにも演出待ちにも出さない", async () => {
      const { token, user } = await createTestUser()
      await insertPathCompletion(user.id, {
        completedAt: new Date("2026-12-01T01:00:00.000Z"),
        tileKey: "passive-voice.basics",
        tileKind: "grammar_section",
      })

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(EMPTY_PATH)
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/path")

      expect(res.status).toBe(401)
    })
  })
})
