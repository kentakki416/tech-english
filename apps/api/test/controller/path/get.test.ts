import request from "supertest"

import { eq, readingAttempts } from "@repo/db"

import { AttemptSubmitController } from "../../../src/controller/attempt/submit"
import { PathGetController } from "../../../src/controller/path/get"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { pathRouter } from "../../../src/routes/path-router"
import { insertPathCompletion, insertWarmupCompletions } from "../../fixture/learning-path"
import { createSubmittedAttempt } from "../../fixture/learning-record"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const learningPathRepository = new DrizzleLearningPathRepository(testDb)

const app = createTestApp()

app.use("/api/path", pathRouter({ get: new PathGetController(learningPathRepository) }))
/**
 * 提出で埋まったマスがボードに出ることを確かめる
 */
app.use(
  "/api/attempt",
  attemptRouter({
    submit: new AttemptSubmitController(
      learningPathRepository,
      new DrizzleLearningRecordRepository(testDb),
      new DrizzlePassageRepository(testDb),
      new DrizzleReadingAttemptRepository(testDb),
      new DrizzleTransactionRunner(testDb),
      new DrizzleUserRepository(testDb),
      new DrizzleVocabularyRepository(testDb),
    ),
  }),
)
attachUnhandledExceptionHandler(app)

const formatToday = (timeZone: string): string => new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date())

const TILE_BASES = [
  { key: "warmup.reading-1", kind: "reading", minutes: 10, title: "読解を 1 問" },
  { key: "warmup.vocabulary-1", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
  { key: "warmup.reading-2", kind: "reading", minutes: 10, title: "読解を 1 問" },
  { key: "warmup.vocabulary-2", kind: "vocabulary", minutes: 4, title: "単語帳を 1 回" },
  { key: "warmup.reading-3", kind: "reading", minutes: 10, title: "仕上げの 1 問" },
]

/**
 * まだのマスの形（読解の行き先の問題は null）
 */
const buildOpenTile = (index: number, state: "current" | "upcoming") => {
  const base = TILE_BASES[index]
  return {
    ...base,
    completed_at: null,
    state,
    target: base?.kind === "reading" ? { passage_id: null, type: "reading" } : { type: "vocabulary" },
  }
}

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
  return { attempt, passage: generated.passage }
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
    it("新しいユーザーは準備運動の 5 マスで、最初のマスが現在地、演出待ちは無い", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        current_tile_key: "warmup.reading-1",
        is_completed: false,
        pending_celebration_tile_keys: [],
        units: [
          {
            completed_tile_count: 0,
            description: "技術文書の英文に慣れる",
            is_completed: false,
            key: "warmup",
            order: 1,
            tiles: [
              buildOpenTile(0, "current"),
              buildOpenTile(1, "upcoming"),
              buildOpenTile(2, "upcoming"),
              buildOpenTile(3, "upcoming"),
              buildOpenTile(4, "upcoming"),
            ],
            title: "準備運動",
          },
        ],
      })
    })

    it("読解を提出すると 1 マス目が完了・演出待ちになり、行き先は解いた問題、現在地は単語のマス", async () => {
      const { token, user } = await createTestUser()
      const { passage } = await submitNewAttempt(token, user.id)

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        current_tile_key: "warmup.vocabulary-1",
        is_completed: false,
        pending_celebration_tile_keys: ["warmup.reading-1"],
      })
      expect(res.body.units[0]).toMatchObject({ completed_tile_count: 1, is_completed: false })
      expect(res.body.units[0].tiles.slice(0, 3)).toEqual([
        { ...TILE_BASES[0], completed_at: expect.any(String), state: "completed", target: { passage_id: passage.id, type: "reading" } },
        buildOpenTile(1, "current"),
        buildOpenTile(2, "upcoming"),
      ])
    })

    it("全部のマスを埋めたら現在地は無く全部完了で、演出待ちは埋まった順", async () => {
      const { token, user } = await createTestUser()
      await insertWarmupCompletions(user.id, 5, new Date("2026-12-01T01:00:00.000Z"))

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        current_tile_key: null,
        is_completed: true,
        pending_celebration_tile_keys: TILE_BASES.map((tile) => tile.key),
      })
      expect(res.body.units[0]).toMatchObject({ completed_tile_count: 5, is_completed: true })
      expect(res.body.units[0].tiles.map((tile: { state: string }) => tile.state)).toEqual(Array(5).fill("completed"))
    })
  })

  describe("異常系", () => {
    it("過去の提出（学習パスを入れる前の記録）ではマスを埋めない", async () => {
      const { token, user } = await createTestUser()
      const generated = await insertGeneratedPassage({ publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })
      await createSubmittedAttempt({
        passageId: generated.passage.id,
        questionIds: generated.questions.map((question) => question.id),
        studyDate: formatToday(user.timezone),
        userId: user.id,
      })

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({ current_tile_key: "warmup.reading-1", pending_celebration_tile_keys: [] })
      expect(res.body.units[0].completed_tile_count).toBe(0)
    })

    it("解いた挑戦がソースの削除で消えても、マスは完了のまま行き先の問題が null になる", async () => {
      const { token, user } = await createTestUser()
      const { attempt } = await submitNewAttempt(token, user.id)
      await testDb.delete(readingAttempts).where(eq(readingAttempts.id, attempt.id))

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.body.current_tile_key).toBe("warmup.vocabulary-1")
      expect(res.body.units[0].tiles[0]).toMatchObject({ state: "completed", target: { passage_id: null, type: "reading" } })
    })

    it("定義に無いキーの完了は、マスにも演出待ちにも出さない", async () => {
      const { token, user } = await createTestUser()
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T01:00:00.000Z"), tileKey: "removed.reading-9", tileKind: "reading" })

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({ current_tile_key: "warmup.reading-1", pending_celebration_tile_keys: [] })
      expect(res.body.units[0].completed_tile_count).toBe(0)
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/path")

      expect(res.status).toBe(401)
    })
  })
})
