import request from "supertest"

import { eq, streakRescues } from "@repo/db"
import { addDaysToDate, getWeekRange } from "@repo/domain"

import { UserStatsController } from "../../../src/controller/user/stats"
import { generateAccessToken } from "../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertGrammarActivity, insertGrammarAnswer, insertGrammarProgress } from "../../fixture/grammar-progress"
import { insertPathCompletion } from "../../fixture/learning-path"
import { createSubmittedAttempt, insertUserGoal } from "../../fixture/learning-record"
import { insertGeneratedPassage } from "../../fixture/passage"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { selectWeeklyMissions } from "../../fixture/weekly-mission"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/user",
  userRouter({
    stats: new UserStatsController(
      {
        grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
        grammarProgressRepository: new DrizzleGrammarProgressRepository(testDb),
        learningRecordRepository: new DrizzleLearningRecordRepository(testDb),
        streakRescueRepository: new DrizzleStreakRescueRepository(testDb),
        userGoalRepository: new DrizzleUserGoalRepository(testDb),
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
        weeklyMissionRepository: new DrizzleWeeklyMissionRepository(testDb),
      },
      { promoProUntil: null },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("GET /api/user/stats", () => {
  describe("正常系", () => {
    it("200 で連続学習日数・目標の進捗・今週の予定と実績・週のミッション・累計・種類別の正答率・最近の挑戦を返す（週のミッションの行は作らない）", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const yesterday = addDaysToDate(today, -1)
      const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published" })
      const questionIds = questions.map((question) => question.id)
      /**
       * 設問は要旨・詳細・語義の順。今日の挑戦は単語の意味を使い、昨日の挑戦はアシストなし
       */
      const todayAttempt = await createSubmittedAttempt({
        correctness: [true, false, true],
        elapsedSeconds: 312,
        passageId: passage.id,
        questionIds,
        studyDate: today,
        submittedAt: new Date(`${yesterday}T23:14:00.000Z`),
        userId: user.id,
        wordLookupCount: 1,
      })
      const yesterdayAttempt = await createSubmittedAttempt({
        elapsedSeconds: 150,
        passageId: passage.id,
        questionIds,
        studyDate: yesterday,
        submittedAt: new Date(`${yesterday}T03:05:00.000Z`),
        userId: user.id,
      })
      await insertUserGoal(user.id, { dailyMinutes: 30, studyWeekdays: ["mon", "wed", "fri"], targetDate: addDaysToDate(today, 30) })
      const weekStart = getWeekRange(today).start
      /**
       * 今日が月曜なら昨日は先週
       */
      const weeklySeconds = 312 + (yesterday >= weekStart ? 150 : 0)

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        goal: {
          days_left: 30,
          goal_text: "英語の公式ドキュメントを辞書なしで読めるようになる",
          is_weekly_achieved: false,
          target_date: addDaysToDate(today, 30),
          weekly_metric: "minutes",
          weekly_progress: Math.floor(weeklySeconds / 60),
          weekly_target: 90,
        },
        has_study_record: true,
        no_assist: { accuracy_percent: 100, correct_count: 3, question_count: 3 },
        recent_attempts: [
          {
            id: todayAttempt.id,
            correct_count: 2,
            elapsed_seconds: 312,
            is_overtime: false,
            passage_id: passage.id,
            question_count: 3,
            study_date: today,
            submitted_at: `${yesterday}T23:14:00.000Z`,
            submitted_time: "08:14",
            title: "Synchronizing with Effects",
            used_assist: true,
          },
          {
            id: yesterdayAttempt.id,
            correct_count: 3,
            elapsed_seconds: 150,
            is_overtime: false,
            passage_id: passage.id,
            question_count: 3,
            study_date: yesterday,
            submitted_at: `${yesterday}T03:05:00.000Z`,
            submitted_time: "12:05",
            title: "Synchronizing with Effects",
            used_assist: false,
          },
        ],
        streak: {
          current: 2,
          longest: 2,
          milestones: [
            { days: 7, is_achieved: false, remaining_days: 5 },
            { days: 30, is_achieved: false, remaining_days: 28 },
            { days: 100, is_achieved: false, remaining_days: 98 },
            { days: 365, is_achieved: false, remaining_days: 363 },
          ],
          recent_days: Array.from({ length: 14 }, (_, index) => {
            const date = addDaysToDate(today, index - 13)
            return { date, has_studied: date === today || date === yesterday, is_rescued: false }
          }),
          rescue_earn_interval_days: 7,
          rescues_available: 0,
          rescues_max: 2,
        },
        today,
        totals: {
          accuracy_percent: 83,
          attempt_count: 2,
          correct_count: 5,
          passage_count: 1,
          question_count: 6,
          study_seconds: 462,
        },
        type_accuracy: [
          { accuracy_percent: 100, correct_count: 2, question_count: 2, type: "main_idea" },
          { accuracy_percent: 50, correct_count: 1, question_count: 2, type: "detail" },
          { accuracy_percent: 100, correct_count: 2, question_count: 2, type: "vocabulary" },
          { accuracy_percent: null, correct_count: 0, question_count: 0, type: "inference" },
          { accuracy_percent: null, correct_count: 0, question_count: 0, type: "purpose" },
        ],
        weakest_question_type: "detail",
        /**
         * 今週の行は無いので、今の予定（週 90 分で段 2）と文法の残り（fixture の節 2 つと章末テスト）から課題を出す。読解の進みは今週の提出の数
         */
        weekly_mission: {
          is_completed: false,
          is_reached: false,
          missions: [
            { kind: "reading", progress: yesterday >= weekStart ? 2 : 1, target: 2 },
            { kind: "vocabulary", progress: 0, target: 20 },
            { kind: "grammar", progress: 0, target: 2 },
          ],
          rescue_earned: false,
        },
        /**
         * 予定は月・水・金に 30 分ずつ。目標は今週に保存したので、今週の月曜から予定の曜日を予定した日にする
         */
        weekly_plan: {
          daily_minutes: 30,
          days: Array.from({ length: 7 }, (_, index) => {
            const date = addDaysToDate(weekStart, index)
            const studySeconds = date === today ? 312 : date === yesterday ? 150 : 0
            return {
              date,
              has_studied: date === today || date === yesterday,
              is_planned: [0, 2, 4].includes(index),
              is_reached: false,
              study_minutes: Math.floor(studySeconds / 60),
            }
          }),
        },
        /**
         * 昨日の挑戦が初めて（10 + 5 × 3）、今日の挑戦は解き直し（5 + 2 × 2）
         */
        xp: { level: { current: 2, progress_xp: 14, remaining_xp: 16 }, this_week: 9 + (yesterday >= weekStart ? 25 : 0), total: 34 },
      })
      expect(await selectWeeklyMissions(user.id)).toEqual([])
    })

    it("no_assist に読み上げだけを使った挑戦は入らず、最近の挑戦ではアシストありになる", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const { passage, questions } = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published" })
      const base = { passageId: passage.id, questionIds: questions.map((question) => question.id), studyDate: today, userId: user.id }
      await createSubmittedAttempt({ ...base, correctness: [true, true, true], listenedBlockCount: 2 })
      await createSubmittedAttempt({ ...base, correctness: [true, false, false] })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.no_assist).toEqual({ accuracy_percent: 33, correct_count: 1, question_count: 3 })
      expect(res.body.totals).toMatchObject({ attempt_count: 2, correct_count: 4, question_count: 6 })
      expect(res.body.recent_attempts.map((attempt: { correct_count: number; used_assist: boolean }) => [attempt.correct_count, attempt.used_assist]))
        .toEqual(expect.arrayContaining([[3, true], [1, false]]))
    })

    it("単語帳だけで続けた日も学習したことに数え、連続学習日数に入り、累計の学習時間に単語帳の秒数が入る", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 40, studyDate: addDaysToDate(today, -1) })
      await insertVocabularyReview(user.id, card.id, { activeSeconds: 50, studyDate: today })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.has_study_record).toBe(true)
      expect(res.body.streak).toMatchObject({ current: 2, longest: 2 })
      expect(res.body.totals).toMatchObject({ attempt_count: 0, study_seconds: 90 })
    })

    it("文法の節を完了した日も学習したことに数え、連続学習日数に入り、累計の学習時間に文法の秒数、XP に節の完了と 1 回目の正解が入る（完了した日で今週か決める）", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const lastSunday = addDaysToDate(getWeekRange(today).start, -1)
      await insertGrammarAnswer(user.id, { activeSeconds: 40, studyDate: lastSunday })
      const lastWeek = await insertGrammarActivity(user.id, { activeSeconds: 10, kind: "complete", sectionKey: "alpha.two", studyDate: lastSunday })
      await insertGrammarProgress(user.id, { completedActivityId: lastWeek.id, completedAt: new Date(`${lastSunday}T03:00:00.000Z`), completedStudyDate: lastSunday, correctCount: 1, exerciseCount: 2, sectionKey: "alpha.two" })
      await insertGrammarAnswer(user.id, { activeSeconds: 50, studyDate: today })
      const thisWeek = await insertGrammarActivity(user.id, { activeSeconds: 20, kind: "complete", sectionKey: "alpha.one", studyDate: today })
      await insertGrammarProgress(user.id, { completedActivityId: thisWeek.id, completedAt: new Date(), completedStudyDate: today, correctCount: 3, sectionKey: "alpha.one" })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.has_study_record).toBe(true)
      expect(res.body.streak.recent_days.at(-1)).toEqual({ date: today, has_studied: true, is_rescued: false })
      expect(res.body.totals).toMatchObject({ attempt_count: 0, study_seconds: 40 + 10 + 50 + 20 })
      expect(res.body.xp).toEqual({ level: { current: 1, progress_xp: 18, remaining_xp: 2 }, this_week: 5 + 3 * 2, total: 5 + 3 * 2 + 5 + 1 * 2 })
    })

    it("XP は、問題ごとに最初の提出を初めて・残りを解き直しに、単語帳の答えを 1 枚 1 として数え、今週（月曜〜日曜）の分は study_date で絞る（週の境目）", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday("Asia/Tokyo")
      const weekStart = getWeekRange(today).start
      const lastSunday = addDaysToDate(weekStart, -1)
      const first = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published", title: "Synchronizing with Effects" })
      const second = await insertGeneratedPassage({ publishedAt: new Date("2026-10-01T03:00:00.000Z"), status: "published", title: "Pod Lifecycle" })
      const firstBase = { passageId: first.passage.id, questionIds: first.questions.map((question) => question.id), userId: user.id }
      /**
       * 先週の日曜に初めて（10 + 5 × 2 = 20。累計だけ）、今週の月曜に解き直し（5 + 2 × 3 = 11）、今日に別の問題を初めて（10 + 5 × 1 = 15）
       */
      await createSubmittedAttempt({ ...firstBase, correctness: [true, true, false], studyDate: lastSunday })
      await createSubmittedAttempt({ ...firstBase, correctness: [true, true, true], studyDate: weekStart })
      await createSubmittedAttempt({
        correctness: [true, false, false],
        passageId: second.passage.id,
        questionIds: second.questions.map((question) => question.id),
        studyDate: today,
        userId: user.id,
      })
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      for (const studyDate of [lastSunday, today, today]) {
        await insertVocabularyReview(user.id, card.id, { studyDate })
      }

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.xp).toEqual({ level: { current: 2, progress_xp: 29, remaining_xp: 1 }, this_week: 11 + 15 + 2, total: 20 + 11 + 15 + 1 + 2 })
    })

    it.each([
      ["今週の月曜 00:00（Asia/Tokyo）に最後のマスを埋めたユニットは今週にも 20", 0, 20],
      ["先週の日曜 23:59:59.999（Asia/Tokyo）に最後のマスを埋めたユニットは累計だけに 20", -1, 0],
    ])("第 1 章（alpha）の 3 マスを埋めたら XP に 20 が入る（週の境目）: %s", async (_label, offsetMs, thisWeek) => {
      const { token, user } = await createTestUser()
      const weekStart = getWeekRange(formatToday("Asia/Tokyo")).start
      const lastCompletedAt = new Date(new Date(`${weekStart}T00:00:00.000+09:00`).getTime() + offsetMs)
      const hourMs = 60 * 60 * 1000
      await insertPathCompletion(user.id, { completedAt: new Date(lastCompletedAt.getTime() - 2 * hourMs), tileKey: "alpha.one", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: new Date(lastCompletedAt.getTime() - hourMs), tileKey: "alpha.two", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: lastCompletedAt, tileKey: "alpha.test", tileKind: "grammar_test" })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.xp).toEqual({ level: { current: 2, progress_xp: 0, remaining_xp: 30 }, this_week: thisWeek, total: 20 })
    })

    it("ユニットのマスが 1 つでも埋まっていなければ（今のユニットに無いキーの行があっても）ユニットの完了の XP が入らない", async () => {
      const { token, user } = await createTestUser()
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T01:00:00.000Z"), tileKey: "alpha.one", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T02:00:00.000Z"), tileKey: "alpha.two", tileKind: "grammar_section" })
      await insertPathCompletion(user.id, { completedAt: new Date("2026-12-01T03:00:00.000Z"), tileKey: "passive-voice.test", tileKind: "grammar_test" })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.xp).toEqual({ level: { current: 1, progress_xp: 0, remaining_xp: 20 }, this_week: 0, total: 0 })
    })

    it("まだ何も学んでいなければ、学習したことが無く、累計 0・正答率 null・目標 null・最近の挑戦なしで 200", async () => {
      const { token } = await createTestUser()
      const today = formatToday("Asia/Tokyo")

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        goal: null,
        has_study_record: false,
        no_assist: { accuracy_percent: null, correct_count: 0, question_count: 0 },
        recent_attempts: [],
        streak: {
          current: 0,
          longest: 0,
          milestones: [
            { days: 7, is_achieved: false, remaining_days: 7 },
            { days: 30, is_achieved: false, remaining_days: 30 },
            { days: 100, is_achieved: false, remaining_days: 100 },
            { days: 365, is_achieved: false, remaining_days: 365 },
          ],
          recent_days: expect.any(Array),
          rescue_earn_interval_days: 7,
          rescues_available: 0,
          rescues_max: 2,
        },
        today,
        totals: { accuracy_percent: null, attempt_count: 0, correct_count: 0, passage_count: 0, question_count: 0, study_seconds: 0 },
        type_accuracy: expect.any(Array),
        weakest_question_type: null,
        weekly_mission: null,
        weekly_plan: null,
        xp: { level: { current: 1, progress_xp: 0, remaining_xp: 20 }, this_week: 0, total: 0 },
      })
      expect(res.body.streak.recent_days).toHaveLength(14)
      expect(res.body.type_accuracy).toHaveLength(5)
    })
  })

  describe("正常系（連続日数の救済）", () => {
    it("昨日を休み救済が 1 つあれば、昨日を救済の日（見込み）にして連続を切らず、救済の行は書き換えない", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertGrammarAnswer(user.id, { studyDate: addDaysToDate(today, -3) })
      await insertGrammarAnswer(user.id, { studyDate: addDaysToDate(today, -2) })
      await testDb.insert(streakRescues).values({ earnedOn: addDaysToDate(today, -10), userId: user.id })

      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.streak).toMatchObject({ current: 2, longest: 2, rescues_available: 0, rescues_max: 2 })
      expect(res.body.streak.recent_days.slice(-3)).toEqual([
        { date: addDaysToDate(today, -2), has_studied: true, is_rescued: false },
        { date: addDaysToDate(today, -1), has_studied: false, is_rescued: true },
        { date: today, has_studied: false, is_rescued: false },
      ])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id))).toMatchObject([{ usedOn: null }])
    })
  })

  describe("異常系", () => {
    it("トークンがない場合、401 を返す", async () => {
      const res = await request(app).get("/api/user/stats")

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("ユーザーが存在しない場合（削除済みユーザーの access token）、401 を返す", async () => {
      const res = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${generateAccessToken(999_999)}`)

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })
  })
})
