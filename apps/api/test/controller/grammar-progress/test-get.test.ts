import request from "supertest"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "../setup"

import { createGrammarProgressTestApp } from "./app"

const app = createGrammarProgressTestApp()

const EXERCISE_KEYS = ["q-1", "q-2", "q-3"]

/**
 * 章 alpha の章末テストに、先頭から correctCount 問だけ正解した答えを提出する
 */
const submitAlphaTest = async (token: string, correctCount: number) =>
  request(app)
    .post("/api/grammar-progress/tests/alpha")
    .set("Authorization", `Bearer ${token}`)
    .send({
      active_seconds: 120,
      answers: EXERCISE_KEYS.map((key, index) => ({ answer: { choice_index: index < correctCount ? 0 : 1, type: "choice" }, exercise_key: key })),
      client_activity_id: crypto.randomUUID(),
    })

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/grammar-progress/tests/:chapter_key", () => {
  describe("正常系", () => {
    it("採点が無ければ、最高点 null・今の問題の数・不合格・最後の採点 null・0 回", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/grammar-progress/tests/alpha").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ best_correct_count: null, chapter_key: "alpha", exercise_count: 3, is_passed: false, last_submission: null, submission_count: 0 })
    })

    it("採点 2 回の後は、最高点とその合格・最後の採点の結果と時刻・回数を返す", async () => {
      const { token } = await createTestUser()
      await submitAlphaTest(token, 3)
      await submitAlphaTest(token, 1)

      const res = await request(app).get("/api/grammar-progress/tests/alpha").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        best_correct_count: 3,
        chapter_key: "alpha",
        exercise_count: 3,
        is_passed: true,
        last_submission: {
          correct_count: 1,
          exercise_count: 3,
          is_passed: false,
          results: EXERCISE_KEYS.map((key, index) => ({
            answer: { choice_index: index < 1 ? 0 : 1, type: "choice" },
            exercise_key: key,
            result: { correct_answer: { choice_index: 0, type: "choice" }, explanation_ja: `${key} の解説`, is_correct: index < 1, mistake_ja: `${key} のよくある間違い`, other_answers: [] },
          })),
          submitted_at: expect.any(String),
        },
        submission_count: 2,
      })
    })
  })

  describe("異常系", () => {
    it.each([
      ["下書きの章", "beta", 404],
      ["無い章", "nothing", 404],
      ["大文字のキー", "Alpha", 400],
    ])("%s なら %i", async (_label, chapterKey, status) => {
      const { token } = await createTestUser()

      const res = await request(app).get(`/api/grammar-progress/tests/${chapterKey}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(status)
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/grammar-progress/tests/alpha")

      expect(res.status).toBe(401)
    })
  })
})
