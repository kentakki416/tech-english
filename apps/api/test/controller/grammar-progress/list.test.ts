import request from "supertest"

import { insertGrammarProgress } from "../../fixture/grammar-progress"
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

describe("GET /api/grammar-progress", () => {
  describe("正常系", () => {
    it("始めた節の行を section_key の順に返し、下書きの章の節の行は返さない", async () => {
      const { token, user } = await createTestUser()
      await insertGrammarProgress(user.id, { exerciseCount: 2, sectionKey: "alpha.two" })
      await insertGrammarProgress(user.id, {
        completedActivityId: 1,
        completedAt: new Date("2026-12-04T03:20:11.204Z"),
        completedStudyDate: "2026-12-04",
        correctCount: 2,
        sectionKey: "alpha.one",
      })
      await insertGrammarProgress(user.id, { sectionKey: "beta.one" })

      const res = await request(app).get("/api/grammar-progress").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        locked_chapter_keys: [],
        sections: [
          { completed_at: "2026-12-04T03:20:11.204Z", correct_count: 2, exercise_count: 3, section_key: "alpha.one" },
          { completed_at: null, correct_count: null, exercise_count: 2, section_key: "alpha.two" },
        ],
        tests: [],
      })
    })

    it("何も始めていなければ空", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/grammar-progress").set("Authorization", `Bearer ${token}`)

      expect(res.body).toEqual({ locked_chapter_keys: [], sections: [], tests: [] })
    })
  })

  describe("異常系", () => {
    it("トークンが無ければ 401", async () => {
      const res = await request(app).get("/api/grammar-progress")

      expect(res.status).toBe(401)
    })
  })
})
