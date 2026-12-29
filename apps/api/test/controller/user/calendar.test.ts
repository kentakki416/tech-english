import request from "supertest"

import { addDaysToDate, convertDateToStudyWeekday, countDaysBetween, getWeekRange, type StudyWeekday } from "@repo/domain"

import { UserCalendarController } from "../../../src/controller/user/calendar"
import { UserPutGoalController } from "../../../src/controller/user/put-goal"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { userRouter } from "../../../src/routes/user-router"
import { insertGrammarActivity, insertGrammarAnswer } from "../../fixture/grammar-progress"
import { createSubmittedAttempt, insertUserGoal } from "../../fixture/learning-record"
import { insertGeneratedPassage } from "../../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/user",
  userRouter({
    calendar: new UserCalendarController(
      {
        learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
        userGoalRepository: new DrizzleUserGoalRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
      },
    ),
    putGoal: new UserPutGoalController(
      { userGoalRepository: new DrizzleUserGoalRepository(testDb), userRepository: new DrizzleUserRepository(testDb) },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

/**
 * 設問 3 問の問題と、その日の提出済みの挑戦（2 問正解・学習秒数 elapsedSeconds）を入れる
 */
const insertStudy = async (userId: number, studyDate: string, elapsedSeconds: number) => {
  const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published" })
  await createSubmittedAttempt({
    correctness: [true, true, false],
    elapsedSeconds,
    passageId: passage.id,
    questionIds: questions.map((question) => question.id),
    studyDate,
    userId,
  })
}

/**
 * from から to までの日のうち、startDate から後の weekdays の曜日の日を返す
 */
const listDatesOnWeekdays = (range: { from: string, to: string }, startDate: string, weekdays: StudyWeekday[]): string[] =>
  Array.from({ length: countDaysBetween(range.from, range.to) + 1 }, (_, index) => addDaysToDate(range.from, index))
    .filter((date) => date >= startDate && weekdays.includes(convertDateToStudyWeekday(date)))

/**
 * カレンダーの from から to までの日のうち、予定した日（is_planned）を返す
 */
const fetchPlannedDates = async (token: string, range: { from: string, to: string }): Promise<string[]> => {
  const res = await request(app).get("/api/user/calendar").query(range).set("Authorization", `Bearer ${token}`)
  expect(res.status).toBe(200)
  return res.body.days.filter((day: { is_planned: boolean }) => day.is_planned).map((day: { date: string }) => day.date)
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/calendar", () => {
  describe("正常系", () => {
    it("期間を省略すると、今日までの年表示の範囲（365 か 366 日）の全日を返し、今日のマスに色の段階が付く", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      await insertStudy(user.id, today, 1000)

      const res = await request(app).get("/api/user/calendar").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ days: expect.any(Array), from: expect.any(String), to: today, today })
      const dayCount = countDaysBetween(res.body.from, res.body.to) + 1
      expect([365, 366]).toContain(dayCount)
      expect(res.body.days).toHaveLength(dayCount)
      expect(res.body.days[0].date).toBe(res.body.from)
      expect(res.body.days[dayCount - 1]).toEqual({
        attempt_count: 1,
        card_count: 0,
        correct_count: 2,
        date: today,
        grammar_section_count: 0,
        grammar_test_count: 0,
        is_planned: false,
        level: 3,
        question_count: 3,
        remembered_count: 0,
        study_seconds: 1000,
      })
    })

    it("単語帳で答えた日は card_count / remembered_count を持ち、色の段階は単語帳の時間を含めて決まる", async () => {
      const { token, user } = await createTestUser()
      await insertStudy(user.id, "2026-10-08", 280)
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 30, grade: "remembered", studyDate: "2026-10-08" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 40, grade: "forgot", studyDate: "2026-10-09" })

      const res = await request(app)
        .get("/api/user/calendar")
        .query({ from: "2026-10-08", to: "2026-10-09" })
        .set("Authorization", `Bearer ${token}`)

      expect(res.body.days).toEqual([
        { attempt_count: 1, card_count: 1, correct_count: 2, date: "2026-10-08", grammar_section_count: 0, grammar_test_count: 0, is_planned: false, level: 2, question_count: 3, remembered_count: 1, study_seconds: 310 },
        { attempt_count: 0, card_count: 1, correct_count: 0, date: "2026-10-09", grammar_section_count: 0, grammar_test_count: 0, is_planned: false, level: 1, question_count: 0, remembered_count: 0, study_seconds: 40 },
      ])
    })

    it("文法だけの日も返し、答え・完了のあった節の数と章末テストの採点の数を持ち、色の段階は文法の時間で決まる", async () => {
      const { token, user } = await createTestUser()
      await insertGrammarAnswer(user.id, { activeSeconds: 200, sectionKey: "alpha.one", studyDate: "2026-10-08" })
      await insertGrammarAnswer(user.id, { activeSeconds: 100, sectionKey: "alpha.one", studyDate: "2026-10-08" })
      await insertGrammarActivity(user.id, { activeSeconds: 20, kind: "complete", sectionKey: "alpha.two", studyDate: "2026-10-08" })
      await insertGrammarActivity(user.id, { activeSeconds: 300, kind: "test", sectionKey: "alpha.test", studyDate: "2026-10-08" })

      const res = await request(app)
        .get("/api/user/calendar")
        .query({ from: "2026-10-08", to: "2026-10-08" })
        .set("Authorization", `Bearer ${token}`)

      expect(res.body.days).toEqual([
        {
          attempt_count: 0,
          card_count: 0,
          correct_count: 0,
          date: "2026-10-08",
          grammar_section_count: 2,
          grammar_test_count: 1,
          is_planned: false,
          level: 2,
          question_count: 0,
          remembered_count: 0,
          study_seconds: 620,
        },
      ])
    })

    it("from〜to を指定すると、days の件数が範囲の日数と一致し、学習していない日は level 0", async () => {
      const { token, user } = await createTestUser()
      await insertStudy(user.id, "2026-10-01", 300)
      await insertStudy(user.id, "2026-10-31", 301)
      await insertStudy(user.id, "2026-11-01", 1801)

      const res = await request(app)
        .get("/api/user/calendar")
        .query({ from: "2026-10-01", to: "2026-10-31" })
        .set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ days: expect.any(Array), from: "2026-10-01", to: "2026-10-31", today: formatToday("Asia/Tokyo") })
      expect(res.body.days).toHaveLength(31)
      expect(res.body.days[0]).toEqual({
        attempt_count: 1,
        card_count: 0,
        correct_count: 2,
        date: "2026-10-01",
        grammar_section_count: 0,
        grammar_test_count: 0,
        is_planned: false,
        level: 1,
        question_count: 3,
        remembered_count: 0,
        study_seconds: 300,
      })
      expect(res.body.days[1]).toEqual({
        attempt_count: 0,
        card_count: 0,
        correct_count: 0,
        date: "2026-10-02",
        grammar_section_count: 0,
        grammar_test_count: 0,
        is_planned: false,
        level: 0,
        question_count: 0,
        remembered_count: 0,
        study_seconds: 0,
      })
      expect(res.body.days[30]).toMatchObject({ date: "2026-10-31", level: 2, study_seconds: 301 })
    })

    it("予定があれば、予定を最後に変えた週の月曜から先の予定の曜日を is_planned にし、それより前の日は予定の曜日でも false", async () => {
      const { token, user } = await createTestUser()
      /**
       * 月・水・金に 30 分ずつ（週の目標の列も 90 分でそろう）
       */
      await insertUserGoal(user.id)
      const weekStart = getWeekRange(formatToday("Asia/Tokyo")).start
      const from = addDaysToDate(weekStart, -7)
      const to = addDaysToDate(weekStart, 13)

      const res = await request(app).get("/api/user/calendar").query({ from, to }).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.days.map((day: { date: string, is_planned: boolean }) => [day.date, day.is_planned])).toEqual(
        Array.from({ length: 21 }, (_, index) => {
          const date = addDaysToDate(from, index)
          return [date, date >= weekStart && ["mon", "wed", "fri"].includes(convertDateToStudyWeekday(date))]
        }),
      )
    })

    it("目標の文だけを保存しても予定の枠の始まり（予定を最後に変えた週の月曜）は変わらず、予定を変えると今週の月曜からになる", async () => {
      const { token, user } = await createTestUser()
      const weekStart = getWeekRange(formatToday("Asia/Tokyo")).start
      const range = { from: addDaysToDate(weekStart, -14), to: addDaysToDate(weekStart, 6) }
      /**
       * 月・水・金に 30 分ずつの予定を、2 週前の月曜（東京の 12 時）に決めた
       */
      await insertUserGoal(user.id, { studyScheduleUpdatedAt: new Date(`${range.from}T03:00:00.000Z`) })

      const textOnlyRes = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ goal_text: "辞書なしで読む", study_schedule: { daily_minutes: 30, weekdays: ["mon", "wed", "fri"] }, target_date: "2027-03-31" })

      expect(textOnlyRes.status).toBe(200)
      expect(await fetchPlannedDates(token, range)).toEqual(listDatesOnWeekdays(range, range.from, ["mon", "wed", "fri"]))

      const scheduleRes = await request(app)
        .put("/api/user/goal")
        .set("Authorization", `Bearer ${token}`)
        .send({ goal_text: "辞書なしで読む", study_schedule: { daily_minutes: 30, weekdays: ["tue", "thu"] }, target_date: "2027-03-31" })

      expect(scheduleRes.status).toBe(200)
      expect(await fetchPlannedDates(token, range)).toEqual(listDatesOnWeekdays(range, weekStart, ["tue", "thu"]))
    })

    it("期間が 366 日（上限ちょうど）なら 200", async () => {
      const { token } = await createTestUser()
      const to = "2026-10-11"
      const from = addDaysToDate(to, -365)

      const res = await request(app).get("/api/user/calendar").query({ from, to }).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.days).toHaveLength(366)
    })
  })

  describe("異常系", () => {
    it.each([
      ["存在しない日付（2026-02-30）", { from: "2026-02-30", to: "2026-03-31" }],
      ["日付の形式でない", { from: "2026/10/01", to: "2026-10-31" }],
      ["期間が 367 日", { from: "2025-10-10", to: "2026-10-11" }],
      ["from が to より後", { from: "2026-10-12", to: "2026-10-11" }],
      ["from だけ", { from: "2026-10-01" }],
    ])("%s は 400", async (_label, query) => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/user/calendar").query(query).set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 400 })
    })

    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/calendar")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/calendar").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
