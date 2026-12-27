import request from "supertest"

import { and, asc, eq, grammarActivities, grammarSectionProgress, learningPathCompletions, streakRescues } from "@repo/db"
import { getWeekRange } from "@repo/domain"

import { insertUserGoal } from "../../fixture/learning-record"
import { insertReadPassage, insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { insertWeeklyMission, selectWeeklyMissions } from "../../fixture/weekly-mission"
import { createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { completeSectionWithCorrectAnswers, CORRECT_ANSWERS, createGrammarProgressTestApp } from "./app"

const app = createGrammarProgressTestApp()

/**
 * 節 alpha.one の確認問題に answers（既定は全問正解）を 1 問ずつ答え、どれも 200 であることを確かめる
 */
const answerAlphaOneExercises = async (token: string, answers: readonly (typeof CORRECT_ANSWERS)[number][] = CORRECT_ANSWERS) => {
  for (const answer of answers) {
    const res = await request(app)
      .post("/api/grammar-progress/sections/alpha.one/answers")
      .set("Authorization", `Bearer ${token}`)
      .send({ ...answer, active_seconds: 30, client_activity_id: crypto.randomUUID() })
    expect(res.status).toBe(200)
  }
}

/**
 * 節 alpha.one の完了の API を、学習時間 20 秒・clientActivityId で呼ぶ
 */
const completeAlphaOneSection = async (token: string, clientActivityId = crypto.randomUUID()) =>
  request(app)
    .post("/api/grammar-progress/sections/alpha.one/complete")
    .set("Authorization", `Bearer ${token}`)
    .send({ active_seconds: 20, client_activity_id: clientActivityId })

/**
 * ユーザーの文法の活動の行（`grammar_activities` テーブル）のうち、kind の行の数を返す
 */
const countActivities = async (userId: number, kind: "answer" | "complete") =>
  testDb.$count(grammarActivities, and(eq(grammarActivities.userId, userId), eq(grammarActivities.kind, kind)))

/**
 * ユーザーの学習パスの埋めたマスの行（`learning_path_completions` テーブル）を id の順に読む
 */
const selectPathRows = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(asc(learningPathCompletions.id))

/**
 * ユーザーの access token を付けて、学習パスの取得の API を呼ぶ
 */
const fetchLearningPath = async (token: string) => request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

const ALPHA_ONE_TILE = { is_unit_completed: false, key: "alpha.one", title: "alpha.one の名前", unit_title: "alpha の章", was_stranded: false }

const ALPHA_TWO_TILE = { is_unit_completed: false, key: "alpha.two", title: "alpha.two の名前", unit_title: "alpha の章", was_stranded: false }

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
    it("現在地の節の全問に答えて完了すると、初めての完了と XP・連続日数・埋めたマスを返し、節を完了にして、そのマスを活動で埋める", async () => {
      const { token, user } = await createTestUser()
      await answerAlphaOneExercises(token)

      const res = await completeAlphaOneSection(token)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        is_first_completion: true,
        rewards: {
          level_up: null,
          path: { completed_tiles: [ALPHA_ONE_TILE] },
          streak: { current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] },
          weekly_mission: null,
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
      const [activity] = await testDb
        .select()
        .from(grammarActivities)
        .where(and(eq(grammarActivities.userId, user.id), eq(grammarActivities.kind, "complete")))
      expect(await selectPathRows(user.id)).toMatchObject([
        { celebratedAt: null, completedAt: activity.createdAt, grammarActivityId: activity.id, tileKey: "alpha.one", tileKind: "grammar_section" },
      ])
      expect((await fetchLearningPath(token)).body).toMatchObject({ current_tile_key: "alpha.two", pending_celebration_tile_keys: ["alpha.one"] })
    })

    it("棚で先に alpha.two を完了していた人が現在地の alpha.one を完了すると、2 マスを同じ時刻に埋めて順に返す", async () => {
      const { token, user } = await createTestUser()
      const ahead = await completeSectionWithCorrectAnswers(app, token, "alpha.two")

      const res = await completeSectionWithCorrectAnswers(app, token, "alpha.one")

      expect(ahead.body.rewards.path).toEqual({ completed_tiles: [] })
      expect(res.body.rewards.path).toEqual({ completed_tiles: [ALPHA_ONE_TILE, ALPHA_TWO_TILE] })
      const rows = await selectPathRows(user.id)
      expect(rows).toMatchObject([
        { grammarActivityId: expect.any(Number), tileKey: "alpha.one" },
        { grammarActivityId: null, tileKey: "alpha.two" },
      ])
      expect(rows[1].completedAt).toEqual(rows[0].completedAt)
      expect((await fetchLearningPath(token)).body).toMatchObject({ current_tile_key: "alpha.test", pending_celebration_tile_keys: ["alpha.one", "alpha.two"] })
    })

    it("同じ client_activity_id で 2 回送っても完了の行とマスの行は 1 つで、completed_at が変わらず、XP・埋めたマス・演出待ちは 1 回分（E4）", async () => {
      const { token, user } = await createTestUser()
      await answerAlphaOneExercises(token)
      const clientActivityId = crypto.randomUUID()

      const first = await completeAlphaOneSection(token, clientActivityId)
      const [before] = await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))
      const second = await completeAlphaOneSection(token, clientActivityId)
      const [after] = await testDb.select().from(grammarSectionProgress).where(eq(grammarSectionProgress.userId, user.id))
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(second.body.rewards.path).toEqual({ completed_tiles: [ALPHA_ONE_TILE] })
      expect(await countActivities(user.id, "complete")).toBe(1)
      expect(after.completedAt).toEqual(before.completedAt)
      expect(stats.body.xp).toEqual({ level: { current: 1, progress_xp: 11, remaining_xp: 14 }, this_week: 11, total: 11 })
      expect(await selectPathRows(user.id)).toHaveLength(1)
      expect((await fetchLearningPath(token)).body.pending_celebration_tile_keys).toEqual(["alpha.one"])
    })

    it("完了済みの節をもう一度完了すると、初めてではなく XP 0 で、完了の活動（学習時間）だけ増える（マスはもう埋まっているので増えない）", async () => {
      const { token, user } = await createTestUser()
      await answerAlphaOneExercises(token)
      await completeAlphaOneSection(token)

      const res = await completeAlphaOneSection(token)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        is_first_completion: false,
        rewards: { path: { completed_tiles: [] }, streak: { is_first_of_day: false }, xp: { breakdown: [], earned: 0 } },
      })
      expect(await countActivities(user.id, "complete")).toBe(2)
      expect(await selectPathRows(user.id)).toHaveLength(1)
    })
  })

  describe("異常系", () => {
    it("未到達の alpha.two を先に完了してもマスは埋まらない", async () => {
      const { token, user } = await createTestUser()

      const res = await completeSectionWithCorrectAnswers(app, token, "alpha.two")

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ is_first_completion: true, rewards: { path: { completed_tiles: [] } } })
      expect(await selectPathRows(user.id)).toHaveLength(0)
      expect((await fetchLearningPath(token)).body).toMatchObject({ current_tile_key: "alpha.one", pending_celebration_tile_keys: [] })
    })

    it("現在地の節の確認問題に答えるだけではマスを埋めない", async () => {
      const { token, user } = await createTestUser()

      await answerAlphaOneExercises(token)

      expect(await selectPathRows(user.id)).toHaveLength(0)
      expect((await fetchLearningPath(token)).body.current_tile_key).toBe("alpha.one")
    })

    it("未回答の設問があれば 409 で、完了の活動を記録しない", async () => {
      const { token, user } = await createTestUser()
      await answerAlphaOneExercises(token, CORRECT_ANSWERS.slice(0, 2))

      const res = await completeAlphaOneSection(token)

      expect(res.status).toBe(409)
      expect(await countActivities(user.id, "complete")).toBe(0)
    })

    it("1 回目に間違えた設問を解き直していなければ 409（境界値）", async () => {
      const { token } = await createTestUser()
      await answerAlphaOneExercises(token, CORRECT_ANSWERS.slice(1))
      await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 30, answer: { choice_index: 1, type: "choice" }, client_activity_id: crypto.randomUUID(), exercise_key: "alpha-choice" })

      const res = await completeAlphaOneSection(token)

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

describe("POST /api/grammar-progress/sections/:section_key/complete（週のミッション）", () => {
  describe("正常系", () => {
    it("予定のあるユーザーの今週の最初の完了で週のミッションの行を作り、文法の課題は残り 2 つ（alpha.two と章末テスト）+ 今週の 1 つまでにする（答えだけでは作らない）", async () => {
      const { token, user } = await createTestUser()
      await insertUserGoal(user.id)
      await answerAlphaOneExercises(token)
      const rowsAfterAnswers = await selectWeeklyMissions(user.id)

      const res = await completeAlphaOneSection(token)

      expect(res.status).toBe(200)
      expect(rowsAfterAnswers).toEqual([])
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedAt: null,
        grammarTarget: 2,
        readingTarget: 2,
        vocabularyTarget: 20,
        weekStart: getWeekRange(formatToday(user.timezone)).start,
      }])
    })

    it("課題の残りが文法 1 つなら、その完了で活動のキーと達成を書き、`weekly_mission` の救済を 1 つ増やす", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertUserGoal(user.id)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 1, reading: 1, vocabulary: 1 })
      await insertReadPassage(user.id, `${today}T03:00:00.000Z`)
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { studyDate: today })
      await answerAlphaOneExercises(token)
      const clientActivityId = crypto.randomUUID()

      const res = await completeAlphaOneSection(token, clientActivityId)

      expect(res.status).toBe(200)
      expect(res.body.rewards.streak.earned_rescue).toBe(false)
      expect(res.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedActivityKey: `grammar_section_completion:${clientActivityId}`,
        completedAt: expect.any(Date),
        rescueEarned: true,
      }])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id)))
        .toMatchObject([{ earnedOn: today, reason: "weekly_mission" }])
    })
  })

  describe("異常系", () => {
    it("同じ client_activity_id の再送では、達成をもう一度書かず救済も増やさない（報酬の weekly_mission は 1 回目と同じ）", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertUserGoal(user.id)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 1, reading: 1, vocabulary: 1 })
      await insertReadPassage(user.id, `${today}T03:00:00.000Z`)
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { studyDate: today })
      await answerAlphaOneExercises(token)
      const clientActivityId = crypto.randomUUID()
      await completeAlphaOneSection(token, clientActivityId)
      const [completed] = await selectWeeklyMissions(user.id)

      const res = await completeAlphaOneSection(token, clientActivityId)

      expect(res.status).toBe(200)
      expect(res.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      expect(await selectWeeklyMissions(user.id)).toEqual([completed])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id))).toHaveLength(1)
    })
  })
})
