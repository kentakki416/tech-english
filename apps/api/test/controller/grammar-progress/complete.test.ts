import request from "supertest"

import { and, eq, grammarActivities, grammarSectionProgress } from "@repo/db"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { CORRECT_ANSWERS, createGrammarProgressTestApp } from "./app"

const app = createGrammarProgressTestApp()

const answerAll = async (token: string, answers: readonly (typeof CORRECT_ANSWERS)[number][] = CORRECT_ANSWERS) => {
  for (const answer of answers) {
    const res = await request(app)
      .post("/api/grammar-progress/sections/alpha.one/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...answer, active_seconds: 30, client_activity_id: crypto.randomUUID() })
    expect(res.status).toBe(200)
  }
}

const complete = async (token: string, clientActivityId = crypto.randomUUID()) =>
  request(app)
    .post("/api/grammar-progress/sections/alpha.one/complete")
    .set("Authorization", `Bearer ${token}`)
    .send({ active_seconds: 20, client_activity_id: clientActivityId })

const countActivities = async (userId: number, kind: "answer" | "complete") =>
  testDb.$count(grammarActivities, and(eq(grammarActivities.userId, userId), eq(grammarActivities.kind, kind)))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/grammar-progress/sections/:section_key/complete", () => {
  describe("正常系", () => {
    it("全問に答えた節を完了すると、初めての完了と節の完了 + 1 回目の正解の XP・連続日数を返し、節を完了にする", async () => {
      const { token, user } = await createTestUser()
      await answerAll(token)

      const res = await complete(token)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        is_first_completion: true,
        rewards: {
          path: { completed_tiles: [] },
          streak: { current: 1, is_first_of_day: true },
          xp: {
            breakdown: [
              { amount: 5, count: 1, kind: "grammar_section_completed" },
              { amount: 6, count: 3, kind: "grammar_section_correct_answers" },
            ],
            earned: 11,
          },
        },
      })
      expect(await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))).toMatchObject([
        { completedAt: expect.any(Date), correctCount: 3, exerciseCount: 3, sectionKey: "alpha.one" },
      ])
    })

    it("同じ client_activity_id で 2 回送っても完了の行は 1 つで、completed_at が変わらず、XP は 1 回分", async () => {
      const { token, user } = await createTestUser()
      await answerAll(token)
      const clientActivityId = crypto.randomUUID()

      const first = await complete(token, clientActivityId)
      const [before] = await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))
      const second = await complete(token, clientActivityId)
      const [after] = await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(await countActivities(user.id, "complete")).toBe(1)
      expect(after.completedAt).toEqual(before.completedAt)
      expect(stats.body.xp).toEqual({ this_week: 11, total: 11 })
    })

    it("完了済みの節をもう一度完了すると、初めてではなく XP 0 で、完了の活動（学習時間）だけ増える", async () => {
      const { token, user } = await createTestUser()
      await answerAll(token)
      await complete(token)

      const res = await complete(token)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_first_completion: false, rewards: { streak: { is_first_of_day: false }, xp: { breakdown: [], earned: 0 } } })
      expect(await countActivities(user.id, "complete")).toBe(2)
    })
  })

  describe("異常系", () => {
    it("未回答の設問があれば 409 で、完了の活動を記録しない", async () => {
      const { token, user } = await createTestUser()
      await answerAll(token, CORRECT_ANSWERS.slice(0, 2))

      const res = await complete(token)

      expect(res.status).toBe(409)
      expect(await countActivities(user.id, "complete")).toBe(0)
    })

    it("1 回目に間違えた設問を解き直していなければ 409（境界値）", async () => {
      const { token } = await createTestUser()
      await answerAll(token, CORRECT_ANSWERS.slice(1))
      await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 30, answer: { choice_index: 1, type: "choice" }, client_activity_id: crypto.randomUUID(), exercise_key: "alpha-choice" })

      const res = await complete(token)

      expect(res.status).toBe(409)
    })

    it("存在しない節・下書きの章の節は 404", async () => {
      const { token } = await createTestUser()

      for (const sectionKey of ["alpha.nothing", "beta.one"]) {
        const res = await request(app)
          .post(`/api/grammar-progress/sections/${sectionKey}/complete`)
          .set("Authorization", `Bearer ${token}`)
          .send({ active_seconds: 20, client_activity_id: crypto.randomUUID() })
        expect(res.status).toBe(404)
      }
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).post("/api/grammar-progress/sections/alpha.one/complete").send({ active_seconds: 20, client_activity_id: crypto.randomUUID() })

      expect(res.status).toBe(401)
    })
  })
})
