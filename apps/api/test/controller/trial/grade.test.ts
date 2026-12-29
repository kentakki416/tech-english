import request from "supertest"

import { readingAttempts } from "@repo/db"
import type { PassageDifficulty } from "@repo/domain"
import { LoggerFactory } from "@repo/logger"

import { TrialGradeController } from "../../../src/controller/trial/grade"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { trialRouter } from "../../../src/routes/trial-router"
import { insertGeneratedPassage } from "../../fixture/passage"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const passageRepository = new DrizzlePassageRepository(testDb)

const app = createTestApp()

app.use("/api/trial", trialRouter({ grade: new TrialGradeController({ passageRepository }) }))
attachUnhandledExceptionHandler(app)

/**
 * 根拠のセグメントの範囲（語義設問の対象語句を用語集から外して分割したとき。test/service/trial-service/fixtures.ts の TRIAL_EVIDENCES と同じ）
 */
const EXPECTED_EVIDENCES = [
  { block_index: 1, quote: "Effects are an escape hatch from the React paradigm.", segment_end: 33, segment_start: 15 },
  { block_index: 2, quote: "it belongs in an event handler, not in an Effect", segment_end: 45, segment_start: 25 },
  { block_index: 1, quote: "Effects are an escape hatch", segment_end: 24, segment_start: 15 },
]

/**
 * 難易度 difficulty の公開中の生成済みの問題（設問・用語集つき）を入れ、入れた行をまとめて返す
 */
const insertPublishedPassageWithDifficulty = async (difficulty: PassageDifficulty) =>
  insertGeneratedPassage({ difficulty, publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })

beforeEach(async () => {
  await cleanupTestData()
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/trial/passage/:id/grade", () => {
  describe("正常系", () => {
    it("ログインせずに、試せる問題の回答を採点して設問ごとの結果を返し、挑戦を保存しない（未回答は不正解）", async () => {
      const { passage, questions } = await insertPublishedPassageWithDifficulty(1)
      const [first, second] = questions

      const res = await request(app)
        .post(`/api/trial/passage/${passage.id}/grade`)
        .send({
          answers: [
            { question_id: first?.id, selected_choice_index: first?.correctChoiceIndex },
            { question_id: second?.id, selected_choice_index: 0 },
          ],
        })

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        correct_count: 1,
        question_count: 3,
        questions: questions.map((question, index) => ({
          id: question.id,
          choices: question.choices,
          choices_ja: question.choicesJa,
          correct_choice_index: question.correctChoiceIndex,
          evidence: EXPECTED_EVIDENCES[index],
          explanation_ja: question.explanationJa,
          is_correct: index === 0,
          order_index: question.orderIndex,
          prompt: question.prompt,
          prompt_ja: question.promptJa,
          selected_choice_index: [first?.correctChoiceIndex, 0, null][index],
          type: question.type,
        })),
      })
      expect(await testDb.select().from(readingAttempts)).toEqual([])
    })
  })

  describe("異常系", () => {
    it("試せる問題でない（Normal の）問題は 404 を返す", async () => {
      await insertPublishedPassageWithDifficulty(1)
      const { passage, questions } = await insertPublishedPassageWithDifficulty(2)

      const res = await request(app)
        .post(`/api/trial/passage/${passage.id}/grade`)
        .send({ answers: [{ question_id: questions[0]?.id, selected_choice_index: 0 }] })

      expect(res.status).toBe(404)
    })

    it("問題に無い設問への回答は 400 を返し、details に回答の位置を入れる", async () => {
      const { passage } = await insertPublishedPassageWithDifficulty(1)

      const res = await request(app)
        .post(`/api/trial/passage/${passage.id}/grade`)
        .send({ answers: [{ question_id: 999_999, selected_choice_index: 0 }] })

      expect(res.status).toBe(400)
      expect(res.body.details).toEqual([expect.objectContaining({ code: "unknown_question", path: ["answers", 0, "question_id"] })])
    })

    it.each([
      ["選択肢の添字が 4 以上", { answers: [{ question_id: 1, selected_choice_index: 4 }] }],
      ["answers が無い", {}],
    ])("リクエストが不正（%s）なら 400 を返す", async (_label, body) => {
      const { passage } = await insertPublishedPassageWithDifficulty(1)

      const res = await request(app).post(`/api/trial/passage/${passage.id}/grade`).send(body)

      expect(res.status).toBe(400)
    })

    it.each([
      ["JSON として読めない", 400, "{\"answers\":"],
      ["100KB を超える", 413, JSON.stringify({ answers: [], padding: "a".repeat(101 * 1024) })],
    ])("body が %s なら %i を返し、error のログに出さない", async (_label, status, body) => {
      const error = vi.spyOn(LoggerFactory.getLogger(), "error")

      const res = await request(app).post("/api/trial/passage/1/grade").set("Content-Type", "application/json").send(body)

      expect(res.status).toBe(status)
      expect(res.body).toEqual({ error: expect.any(String), status_code: status })
      expect(error).not.toHaveBeenCalled()
    })
  })
})
