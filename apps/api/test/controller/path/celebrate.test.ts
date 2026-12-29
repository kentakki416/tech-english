import request from "supertest"

import { ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES } from "@repo/api-schema"
import { eq, learningPathCompletions } from "@repo/db"
import { createEventTracker } from "@repo/events"

import { PathCelebrateController } from "../../../src/controller/path/celebrate"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { pathRouter } from "../../../src/routes/path-router"
import { insertPathCompletion } from "../../fixture/learning-path"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use("/api/path", pathRouter({ celebrate: new PathCelebrateController(
  { learningPathRepository: new DrizzleLearningPathRepository(testDb) },
  { eventTracker: createEventTracker({ type: "none" }) },
) }))
attachUnhandledExceptionHandler(app)

/**
 * 演出待ちの文法のマスを入れる（count が 2 なら章末テストのマスも）
 */
const insertGrammarTileCompletions = async (userId: number, count: 1 | 2) => {
  await insertPathCompletion(userId, { completedAt: new Date("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })
  if (count === 2) {
    await insertPathCompletion(userId, { completedAt: new Date("2026-12-04T02:00:00.000Z"), tileKey: "passive-voice.test", tileKind: "grammar_test" })
  }
}

/**
 * ユーザーの学習パスの埋めたマスごとの、演出を見た日時（まだなら null）を、マスのキーを鍵にしたオブジェクトで返す
 */
const selectCelebratedAt = async (userId: number) => {
  const rows = await testDb
    .select({ celebratedAt: learningPathCompletions.celebratedAt, tileKey: learningPathCompletions.tileKey })
    .from(learningPathCompletions)
    .where(eq(learningPathCompletions.userId, userId))
    .orderBy(learningPathCompletions.id)
  return Object.fromEntries(rows.map((row) => [row.tileKey, row.celebratedAt]))
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/path/celebrations", () => {
  describe("正常系", () => {
    it("204 で送ったマスにだけ演出を見せた時刻が入る", async () => {
      const { token, user } = await createTestUser()
      await insertGrammarTileCompletions(user.id, 2)

      const res = await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: ["passive-voice.basics"] })

      expect(res.status).toBe(204)
      expect(res.body).toEqual({})
      expect(await selectCelebratedAt(user.id)).toEqual({ "passive-voice.basics": expect.any(Date), "passive-voice.test": null })
    })

    it("冪等: 同じキーを 2 回送っても 204 で、時刻は 1 回目のまま", async () => {
      const { token, user } = await createTestUser()
      await insertGrammarTileCompletions(user.id, 1)
      await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: ["passive-voice.basics"] })
      const first = await selectCelebratedAt(user.id)

      const res = await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: ["passive-voice.basics"] })

      expect(res.status).toBe(204)
      expect(await selectCelebratedAt(user.id)).toEqual(first)
    })

    it(`知らないキー・埋まっていないキーが混じっていても 204 で、ほかのユーザーのマスは変えない（キーは ${ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES} 個まで。境界値）`, async () => {
      const { token, user } = await createTestUser()
      const other = await createTestUser()
      await insertGrammarTileCompletions(user.id, 1)
      await insertGrammarTileCompletions(other.user.id, 1)
      const tileKeys = [
        "passive-voice.basics",
        "passive-voice.practice",
        ...Array.from({ length: ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES - 2 }, (_, index) => `unknown.tile-${index}`),
      ]

      const res = await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send({ tile_keys: tileKeys })

      expect(res.status).toBe(204)
      expect(await selectCelebratedAt(user.id)).toEqual({ "passive-voice.basics": expect.any(Date) })
      expect(await selectCelebratedAt(other.user.id)).toEqual({ "passive-voice.basics": null })
    })
  })

  describe("異常系", () => {
    it.each([
      ["空の配列", { tile_keys: [] }],
      [`${ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES + 1} 個`, { tile_keys: Array.from({ length: ACKNOWLEDGE_PATH_CELEBRATIONS_MAX_TILES + 1 }, (_, index) => `k-${index}`) }],
      ["文字列でない", { tile_keys: [1] }],
      ["空文字", { tile_keys: [""] }],
      ["tile_keys の欠落", {}],
    ])("%s は 400 で、何も変えない", async (_label, body) => {
      const { token, user } = await createTestUser()
      await insertGrammarTileCompletions(user.id, 1)

      const res = await request(app).post("/api/path/celebrations").set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(400)
      expect(await selectCelebratedAt(user.id)).toEqual({ "passive-voice.basics": null })
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).post("/api/path/celebrations").send({ tile_keys: ["passive-voice.basics"] })

      expect(res.status).toBe(401)
    })
  })
})
