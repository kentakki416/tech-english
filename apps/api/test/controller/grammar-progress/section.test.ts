import request from "supertest"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis } from "../setup"

import { createGrammarProgressTestApp } from "./app"

const app = createGrammarProgressTestApp()

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/grammar-progress/sections/:section_key", () => {
  describe("正常系", () => {
    it("答えた設問だけを、回数・1 回目の正誤・最後の答えと結果で返し、答えていない設問の正解・解説は返さない", async () => {
      const { token } = await createTestUser()
      for (const choiceIndex of [1, 0]) {
        await request(app)
          .post("/api/grammar-progress/sections/alpha.one/answers")
          .set("Authorization", `Bearer ${token}`)
          .send({ active_seconds: 30, answer: { choice_index: choiceIndex, type: "choice" }, client_activity_id: crypto.randomUUID(), exercise_key: "alpha-choice" })
      }

      const res = await request(app).get("/api/grammar-progress/sections/alpha.one").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        completed_at: null,
        completion: { can_complete: false, retry_exercise_keys: [], unanswered_exercise_keys: ["alpha-reorder", "alpha-fill"] },
        exercises: [
          {
            answer_count: 2,
            exercise_key: "alpha-choice",
            first_is_correct: false,
            last_answer: { choice_index: 0, type: "choice" },
            last_result: {
              correct_answer: { choice_index: 0, type: "choice" },
              explanation_ja: "alpha-choice の解説",
              is_correct: true,
              mistake_ja: "alpha-choice のよくある間違い",
              other_answers: [],
            },
          },
        ],
        section_key: "alpha.one",
      })
      expect(JSON.stringify(res.body)).not.toContain("並べ替えの解説")
    })

    it("まだ何も答えていなければ設問は空", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/grammar-progress/sections/alpha.one").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ completed_at: null, exercises: [], section_key: "alpha.one" })
    })
  })

  describe("異常系", () => {
    it.each([["alpha.nothing"], ["beta.one"]])("見えない節 %s は 404", async (sectionKey) => {
      const { token } = await createTestUser()

      const res = await request(app).get(`/api/grammar-progress/sections/${sectionKey}`).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(404)
    })

    it("キーの形が違えば 400、トークンが無ければ 401", async () => {
      const { token } = await createTestUser()

      expect((await request(app).get("/api/grammar-progress/sections/Alpha").set("Authorization", `Bearer ${token}`)).status).toBe(400)
      expect((await request(app).get("/api/grammar-progress/sections/alpha.one")).status).toBe(401)
    })
  })
})
