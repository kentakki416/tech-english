import request from "supertest"

import { eq, learningPathCompletions } from "@repo/db"
import { NoopEventTracker } from "@repo/events"

import { AttemptSubmitController } from "../../../src/controller/attempt/submit"
import { PathGetController } from "../../../src/controller/path/get"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { pathRouter } from "../../../src/routes/path-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertPathCompletion } from "../../fixture/learning-path"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

/**
 * 渡したカタログ（既定は fixture）を本番と同じく下書きを出さずに読む、学習パスの取得の Controller を作る
 */
const createPathController = (catalog = buildGrammarCatalogFixture()) =>
  new PathGetController(
    new PackageGrammarContentRepository({ catalog, includeDrafts: false }),
    new DrizzleLearningPathRepository(testDb),
    new DrizzleUserSubscriptionRepository(testDb),
    null,
  )

const app = createTestApp()

app.use("/api/path", pathRouter({ get: createPathController() }))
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
      new DrizzleStreakRescueRepository(testDb),
      new DrizzleTransactionRunner(testDb),
      new DrizzleUserRepository(testDb),
      new NoopEventTracker(),
    ),
  }),
)
attachUnhandledExceptionHandler(app)

const EMPTY_PATH = { current_tile_key: null, is_completed: false, pending_celebration_tile_keys: [], units: [] }

/**
 * alpha の 3 マスの、まだどれも埋まっていないときの形
 */
const ALPHA_TILES = [
  {
    completed_at: null,
    key: "alpha.one",
    kind: "grammar_section",
    minutes: 3,
    state: "current",
    target: { section_key: "alpha.one", section_type: "read", type: "grammar_section" },
    title: "alpha.one の名前",
  },
  {
    completed_at: null,
    key: "alpha.two",
    kind: "grammar_section",
    minutes: 5,
    state: "upcoming",
    target: { section_key: "alpha.two", section_type: "practice", type: "grammar_section" },
    title: "alpha.two の名前",
  },
  {
    completed_at: null,
    key: "alpha.test",
    kind: "grammar_test",
    minutes: 10,
    state: "upcoming",
    target: { chapter_key: "alpha", type: "grammar_test" },
    title: "章末テスト：alpha",
  },
]

/**
 * 学習パスの取得のレスポンスで期待するユニット alpha（最初のマスが今のマスで、どのマスも埋まっていない）を作る。overrides で埋めたマスの数・完了・マスを上書きする
 */
const buildAlphaUnit = (overrides: { completed_tile_count?: number; is_completed?: boolean; tiles?: unknown[] } = {}) => ({
  chapter_key: "alpha",
  completed_tile_count: 0,
  description: "alpha の説明",
  is_completed: false,
  key: "alpha",
  order: 1,
  tiles: ALPHA_TILES,
  title: "alpha の章",
  ...overrides,
})

/**
 * 公開中の問題の挑戦中（開始から 10 分）を入れて提出し、200 であることを確かめる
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
    it("新しいユーザーは、第 1 章のユニットの 1 つめの節が現在地で、章のキーと節の種類を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ current_tile_key: "alpha.one", is_completed: false, pending_celebration_tile_keys: [], units: [buildAlphaUnit()] })
    })

    it("ユニットの全部のマスが埋まると、全部完了で現在地が無く、演出待ちを埋まった順に返す", async () => {
      const { token, user } = await createTestUser()
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T01:00:00.000Z"), tileKey: "alpha.one", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T02:00:00.000Z"), tileKey: "alpha.two", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T03:00:00.000Z"), tileKey: "alpha.test", tileKind: "grammar_test" })

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        current_tile_key: null,
        is_completed: true,
        pending_celebration_tile_keys: ["alpha.one", "alpha.two", "alpha.test"],
        units: [
          buildAlphaUnit({
            completed_tile_count: 3,
            is_completed: true,
            tiles: [
              { ...ALPHA_TILES[0], completed_at: "2026-12-01T01:00:00.000Z", state: "completed" },
              { ...ALPHA_TILES[1], completed_at: "2026-12-01T02:00:00.000Z", state: "completed" },
              { ...ALPHA_TILES[2], completed_at: "2026-12-01T03:00:00.000Z", state: "completed" },
            ],
          }),
        ],
      })
    })

    it("読解を提出しても、現在地は 1 つめの節のままでマスの行も増えない", async () => {
      const { token, user } = await createTestUser()
      await submitNewAttempt(token, user.id)

      const res = await request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ current_tile_key: "alpha.one", is_completed: false, pending_celebration_tile_keys: [], units: [buildAlphaUnit()] })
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
      expect(res.body).toEqual({ current_tile_key: "alpha.one", is_completed: false, pending_celebration_tile_keys: [], units: [buildAlphaUnit()] })
    })

    it("見える章が無ければ（第 1 章が下書き）、空のパスで、全部完了とは言わない", async () => {
      const fixture = buildGrammarCatalogFixture()
      const allDraft = {
        parts: fixture.parts.map((part) => ({ ...part, chapters: part.chapters.map((chapter) => ({ ...chapter, status: "draft" as const })) })),
      }
      const draftApp = createTestApp()
      draftApp.use("/api/path", pathRouter({ get: createPathController(allDraft) }))
      attachUnhandledExceptionHandler(draftApp)
      const { token } = await createTestUser()

      const res = await request(draftApp).get("/api/path").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual(EMPTY_PATH)
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/path")

      expect(res.status).toBe(401)
    })
  })
})
