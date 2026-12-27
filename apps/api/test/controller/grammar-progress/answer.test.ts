import request from "supertest"

import { eq, grammarActivities, grammarSectionProgress } from "@repo/db"

import { createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { createGrammarProgressTestApp } from "./app"

const app = createGrammarProgressTestApp()

/**
 * alpha-choice に 1 番を選んだ答えのリクエストのボディを作る。client_activity_id は毎回変え、overrides で項目を上書きする
 */
const buildAnswerRequestBody = (overrides: Record<string, unknown> = {}) => ({
  active_seconds: 42,
  answer: { choice_index: 1, type: "choice" },
  client_activity_id: crypto.randomUUID(),
  exercise_key: "alpha-choice",
  ...overrides,
})

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/grammar-progress/sections/:section_key/answers", () => {
  describe("正常系", () => {
    it("間違えた答えに、正誤・正しい答え・解説・よくある間違いと完了の状態を返し、答えと進みの行を入れる", async () => {
      const { token, user } = await createTestUser()

      const res = await request(app).post("/api/grammar-progress/sections/alpha.one/answers").set("Authorization", `Bearer ${token}`).send(buildAnswerRequestBody())

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        completion: { can_complete: false, retry_exercise_keys: ["alpha-choice"], unanswered_exercise_keys: ["alpha-reorder", "alpha-fill"] },
        result: {
          correct_answer: { choice_index: 0, type: "choice" },
          explanation_ja: "alpha-choice の解説",
          is_correct: false,
          mistake_ja: "alpha-choice のよくある間違い",
          other_answers: [],
        },
      })
      expect(await testDb.select().from(grammarActivities).where(eq(grammarActivities.userId, user.id))).toMatchObject([
        { activeSeconds: 42, answer: { choiceIndex: 1, type: "choice" }, exerciseKey: "alpha-choice", isCorrect: false, kind: "answer", sectionKey: "alpha.one" },
      ])
      expect(await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))).toMatchObject([
        { completedAt: null, exerciseCount: 3, sectionKey: "alpha.one" },
      ])
    })

    it("並べ替えと穴埋めの正解を採点し、穴埋めは空白と大文字をならす", async () => {
      const { token } = await createTestUser()

      const reorder = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { tokens: ["This", "setting", "is", "ignored."], type: "reorder" }, exercise_key: "alpha-reorder" }))
      const fill = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: "  Is Called. ", type: "fill_blank" }, exercise_key: "alpha-fill" }))

      expect(reorder.body.result).toMatchObject({ correct_answer: { tokens: ["This", "setting", "is", "ignored."], type: "reorder" }, is_correct: true, other_answers: [] })
      expect(fill.body.result).toMatchObject({ correct_answer: { text: "is called", type: "fill_blank" }, is_correct: true, other_answers: [{ text: "gets called", type: "fill_blank" }] })
    })

    it("穴埋めを別解で正解すると、打った文字ではなく合った別解を正しい答えにし、最初の候補をほかの答え方に返す。開き直した節の進みでも同じ", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: " Gets Called. ", type: "fill_blank" }, exercise_key: "alpha-fill" }))
      const progress = await request(app).get("/api/grammar-progress/sections/alpha.one").set("Authorization", `Bearer ${token}`)

      const expectedResult = { correct_answer: { text: "gets called", type: "fill_blank" }, is_correct: true, other_answers: [{ text: "is called", type: "fill_blank" }] }
      expect(res.body.result).toMatchObject(expectedResult)
      expect(progress.body.exercises).toMatchObject([{ exercise_key: "alpha-fill", last_result: expectedResult }])
    })

    it("穴埋めを間違えると、最初の候補を正しい答えにし、残りの候補をほかの答え方に返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: "called", type: "fill_blank" }, exercise_key: "alpha-fill" }))

      expect(res.body.result).toMatchObject({ correct_answer: { text: "is called", type: "fill_blank" }, is_correct: false, other_answers: [{ text: "gets called", type: "fill_blank" }] })
    })

    it("穴埋めは全角の英数字・全角の空白で打っても正しい語なら正解にし、違う語は不正解のまま", async () => {
      const { token } = await createTestUser()

      const correct = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: "Ｉｓ\u3000Ｃａｌｌｅｄ．", type: "fill_blank" }, exercise_key: "alpha-fill" }))
      const wrong = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: "ｗａｓ\u3000ｃａｌｌｅｄ", type: "fill_blank" }, exercise_key: "alpha-fill" }))

      expect(correct.body.result).toMatchObject({ is_correct: true })
      expect(wrong.body.result).toMatchObject({ is_correct: false })
    })

    it("同じ client_activity_id で 2 回送っても答えの行は 1 つで、同じ返事を返す", async () => {
      const { token, user } = await createTestUser()
      const body = buildAnswerRequestBody()

      const first = await request(app).post("/api/grammar-progress/sections/alpha.one/answers").set("Authorization", `Bearer ${token}`).send(body)
      const second = await request(app).post("/api/grammar-progress/sections/alpha.one/answers").set("Authorization", `Bearer ${token}`).send(body)

      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(await testDb.$count(grammarActivities, eq(grammarActivities.userId, user.id))).toBe(1)
    })
  })

  describe("異常系", () => {
    it("トークンが無ければ 401", async () => {
      const res = await request(app).post("/api/grammar-progress/sections/alpha.one/answers").send(buildAnswerRequestBody())

      expect(res.status).toBe(401)
    })

    it.each([
      ["節のキーの形が違う", "/api/grammar-progress/sections/Alpha.One/answers", buildAnswerRequestBody()],
      ["答えに type が無い", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { choice_index: 0 } })],
      ["choice_index が整数でない", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { choice_index: 0.5, type: "choice" } })],
      ["client_activity_id が UUID でない", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ client_activity_id: "not-uuid" })],
      ["active_seconds が負", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ active_seconds: -1 })],
      ["答えの形式が設問と違う", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { text: "is called", type: "fill_blank" } })],
      ["4 択の番号が範囲外", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { choice_index: 4, type: "choice" } })],
      ["穴埋めが空白だけ", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { text: " \u3000 ", type: "fill_blank" }, exercise_key: "alpha-fill" })],
      ["穴埋めが全角のピリオドだけ", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { text: "．", type: "fill_blank" }, exercise_key: "alpha-fill" })],
      ["穴埋めに NUL 文字がある", "/api/grammar-progress/sections/alpha.one/answers", buildAnswerRequestBody({ answer: { text: "is\u0000called", type: "fill_blank" }, exercise_key: "alpha-fill" })],
    ])("%s なら 400 で、何も記録しない", async (_label, path, body) => {
      const { token, user } = await createTestUser()

      const res = await request(app).post(path).set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(400)
      expect(await testDb.$count(grammarActivities, eq(grammarActivities.userId, user.id))).toBe(0)
    })

    it.each([
      ["存在しない節", "alpha.nothing", "alpha-choice"],
      ["下書きの章の節", "beta.one", "beta.one-q"],
      ["その節に無い設問", "alpha.one", "alpha-two-1"],
    ])("%s なら 404", async (_label, sectionKey, exerciseKey) => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post(`/api/grammar-progress/sections/${sectionKey}/answers`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ exercise_key: exerciseKey }))

      expect(res.status).toBe(404)
    })

    it("同じ client_activity_id を別の設問に使うと 409", async () => {
      const { token } = await createTestUser()
      const clientActivityId = crypto.randomUUID()
      await request(app).post("/api/grammar-progress/sections/alpha.one/answers").set("Authorization", `Bearer ${token}`).send(buildAnswerRequestBody({ client_activity_id: clientActivityId }))

      const res = await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send(buildAnswerRequestBody({ answer: { text: "is called", type: "fill_blank" }, client_activity_id: clientActivityId, exercise_key: "alpha-fill" }))

      expect(res.status).toBe(409)
    })
  })
})
