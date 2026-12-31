import request from "supertest"

import { UserHistoryController } from "../../../src/controller/user/history"
import { generateAccessToken } from "../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertGrammarActivity, insertGrammarAnswer } from "../../fixture/grammar-progress"
import { createSubmittedAttempt } from "../../fixture/learning-record"
import { insertGeneratedPassage } from "../../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/user",
  userRouter({
    history: new UserHistoryController(
      {
        grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
        learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
      },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

/**
 * ログインしたユーザー（Asia/Tokyo）の学習を入れる。10-10 は読解（21:10 JST）・文法（節 alpha.one を 20:40〜20:45 JST に答えて完了）・単語帳（19:03 JST まで 2 枚）、
 * 10-08 は文法だけ（章末テスト 2 / 3 を 18:30 JST）、10-05 は読解だけ。他のユーザーの学習も入れる
 */
const setupStudy = async () => {
  const { token, user } = await createTestUser({ email: "learner@example.com" })
  const { user: otherUser } = await createTestUser({ email: "other@example.com" })
  const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published", title: "Synchronizing with Effects" })
  const base = { passageId: passage.id, questionIds: questions.map((question) => question.id) }
  const attempt = await createSubmittedAttempt({
    ...base,
    correctness: [true, false, true],
    elapsedSeconds: 312,
    studyDate: "2026-10-10",
    submittedAt: new Date("2026-10-10T12:10:00.000Z"),
    userId: user.id,
  })
  await createSubmittedAttempt({ ...base, elapsedSeconds: 200, studyDate: "2026-10-05", userId: user.id })
  await createSubmittedAttempt({ ...base, studyDate: "2026-10-10", userId: otherUser.id })
  await insertGrammarAnswer(user.id, { activeSeconds: 120, isCorrect: false, studyDate: "2026-10-10", createdAt: new Date("2026-10-10T11:40:00.000Z") })
  await insertGrammarAnswer(user.id, { activeSeconds: 40, studyDate: "2026-10-10", createdAt: new Date("2026-10-10T11:42:00.000Z") })
  await insertGrammarActivity(user.id, { activeSeconds: 30, kind: "complete", sectionKey: "alpha.one", studyDate: "2026-10-10", createdAt: new Date("2026-10-10T11:45:00.000Z") })
  const test = await insertGrammarActivity(user.id, {
    activeSeconds: 540,
    answer: { items: [] },
    correctCount: 2,
    exerciseCount: 3,
    kind: "test",
    sectionKey: "alpha.test",
    studyDate: "2026-10-08",
    createdAt: new Date("2026-10-08T09:30:00.000Z"),
  })
  await insertGrammarAnswer(otherUser.id, { studyDate: "2026-10-08" })
  const card = await insertVocabularyCard(user.id, { lemma: "deprecate" })
  await insertVocabularyReview(user.id, card.id, { activeSeconds: 12, grade: "remembered", studyDate: "2026-10-10", createdAt: new Date("2026-10-10T10:00:00.000Z") })
  await insertVocabularyReview(user.id, card.id, { activeSeconds: 9, grade: "forgot", studyDate: "2026-10-10", createdAt: new Date("2026-10-10T10:03:00.000Z") })
  return { attempt, passage, test, token }
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/history", () => {
  describe("正常系", () => {
    it("学習した日を新しい順に、読解・文法・単語帳の行を時刻の新しい順に返す。時刻はユーザーのタイムゾーン、文法には題名を付ける", async () => {
      const { attempt, passage, test, token } = await setupStudy()

      const res = await request(app).get("/api/user/history").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        days: [
          {
            date: "2026-10-10",
            entries: [
              {
                id: attempt.id,
                correct_count: 2,
                elapsed_seconds: 312,
                is_overtime: false,
                kind: "reading",
                passage_id: passage.id,
                question_count: 3,
                study_date: "2026-10-10",
                submitted_at: "2026-10-10T12:10:00.000Z",
                submitted_time: "21:10",
                title: "Synchronizing with Effects",
                used_assist: false,
              },
              {
                answer_count: 2,
                correct_answer_count: 1,
                is_completed: true,
                kind: "grammar_section",
                section_key: "alpha.one",
                study_seconds: 190,
                time: "20:45",
                title: "alpha.one の名前",
              },
              { card_count: 2, kind: "vocabulary", remembered_count: 1, study_seconds: 21, time: "19:03" },
            ],
            study_seconds: 312 + 190 + 21,
          },
          {
            date: "2026-10-08",
            entries: [
              {
                id: test.id,
                correct_count: 2,
                exercise_count: 3,
                is_passed: false,
                kind: "grammar_test",
                section_key: "alpha.test",
                study_seconds: 540,
                time: "18:30",
                title: "章末テスト：alpha",
              },
            ],
            study_seconds: 540,
          },
          { date: "2026-10-05", entries: [expect.objectContaining({ kind: "reading", study_date: "2026-10-05" })], study_seconds: 200 },
        ],
        next_cursor: null,
      })
    })

    it("limit 日ずつ返し、next_cursor を before に渡すと続きの日が取れる。最後のページの next_cursor は null", async () => {
      const { token } = await setupStudy()

      const firstPage = await request(app).get("/api/user/history").query({ limit: 2 }).set("Authorization", `Bearer ${token}`)
      const secondPage = await request(app).get("/api/user/history").query({ before: firstPage.body.next_cursor, limit: 2 }).set("Authorization", `Bearer ${token}`)

      expect(firstPage.body.days.map((day: { date: string }) => day.date)).toEqual(["2026-10-10", "2026-10-08"])
      expect(firstPage.body.next_cursor).toBe("2026-10-08")
      expect(secondPage.body.days.map((day: { date: string }) => day.date)).toEqual(["2026-10-05"])
      expect(secondPage.body.next_cursor).toBeNull()
    })

    it("date を指定するとその日だけを返し、学習していない日なら days は空", async () => {
      const { token } = await setupStudy()

      const grammarOnlyDay = await request(app).get("/api/user/history").query({ date: "2026-10-08" }).set("Authorization", `Bearer ${token}`)
      const noStudyDay = await request(app).get("/api/user/history").query({ date: "2026-10-09" }).set("Authorization", `Bearer ${token}`)

      expect(grammarOnlyDay.status).toBe(200)
      expect(grammarOnlyDay.body.days.map((day: { date: string, entries: { kind: string }[] }) => [day.date, day.entries.map((entry) => entry.kind)])).toEqual([
        ["2026-10-08", ["grammar_test"]],
      ])
      expect(noStudyDay.body).toEqual({ days: [], next_cursor: null })
    })
  })

  describe("異常系", () => {
    it.each([
      ["limit が 32（上限 + 1）", { limit: 32 }],
      ["limit が 0", { limit: 0 }],
      ["存在しない日付", { date: "2026-02-30" }],
      ["before が日付でない", { before: "yesterday" }],
      ["before と date を同時に指定", { before: "2026-10-10", date: "2026-10-08" }],
    ])("%s は 400", async (_label, query) => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/user/history").query(query).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/history")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/history").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
