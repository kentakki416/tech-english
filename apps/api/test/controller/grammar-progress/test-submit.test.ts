import request from "supertest"

import { and, eq, grammarActivities, grammarSectionProgress, learningPathCompletions } from "@repo/db"
import { getWeekRange } from "@repo/domain"

import { insertUserGoal } from "../../fixture/learning-record"
import { insertReadPassage, insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { insertWeeklyMission, selectWeeklyMissions } from "../../fixture/weekly-mission"
import { createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { answerSectionCorrectly, completeSectionWithCorrectAnswers, createGrammarProgressTestApp } from "./app"

/**
 * 章 alpha の章末テストを 10 問にして、70% ちょうどを確かめる
 */
const app = createGrammarProgressTestApp({ testExerciseCount: 10 })

const EXERCISE_KEYS = Array.from({ length: 10 }, (_, index) => `q-${index + 1}`)

/**
 * 章末テストの答えを、correctCount 問目までを正解（0）、残りを不正解（1）にして作る
 */
const buildAnswers = (correctCount: number) =>
  EXERCISE_KEYS.map((key, index) => ({ answer: { choice_index: index < correctCount ? 0 : 1, type: "choice" }, exercise_key: key }))

/**
 * 章 chapterKey（既定は alpha）の章末テストの提出の API を、body で呼ぶ
 */
const submitGrammarTest = async (token: string, body: Record<string, unknown>, chapterKey = "alpha") =>
  request(app).post(`/api/grammar-progress/tests/${chapterKey}`).set("Authorization", `Bearer ${token}`).send(body)

/**
 * 先頭から correctCount 問だけ正解した、章末テストの提出のリクエストのボディを作る。client_activity_id は毎回変え、overrides で項目を上書きする
 */
const buildSubmitRequestBody = (correctCount: number, overrides: Record<string, unknown> = {}) => ({
  active_seconds: 412,
  answers: buildAnswers(correctCount),
  client_activity_id: crypto.randomUUID(),
  ...overrides,
})

/**
 * ユーザーの章末テストの採点の行（`grammar_activities` テーブルの kind = 'test'）を読む
 */
const selectTestRows = async (userId: number) =>
  testDb.select().from(grammarActivities).where(and(eq(grammarActivities.userId, userId), eq(grammarActivities.kind, "test")))

/**
 * ユーザーの章 alpha の章末テストの進み（`grammar_section_progress` テーブルの alpha.test の行）を読む。無ければ undefined を返す
 */
const selectTestProgress = async (userId: number) => {
  const [row] = await testDb
    .select()
    .from(grammarSectionProgress)
    .where(and(eq(grammarSectionProgress.userId, userId), eq(grammarSectionProgress.sectionKey, "alpha.test")))
  return row
}

/**
 * ユーザーの学習パスの埋めたマスの行（`learning_path_completions` テーブル）の数を返す
 */
const countPathRows = async (userId: number) => testDb.$count(learningPathCompletions, eq(learningPathCompletions.userId, userId))

/**
 * ユーザーの access token を付けて、学習パスの取得の API を呼ぶ
 */
const fetchLearningPath = async (token: string) => request(app).get("/api/path").set("Authorization", `Bearer ${token}`)

/**
 * 節 alpha.two の完了の API を、body で呼ぶ
 */
const completeAlphaTwo = async (token: string, body: Record<string, unknown>) =>
  request(app).post("/api/grammar-progress/sections/alpha.two/complete").set("Authorization", `Bearer ${token}`).send(body)

/**
 * ユーザーの学習の成績を取得し、累計の XP を返す
 */
const getXpTotal = async (token: string): Promise<number> =>
  (await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)).body.xp.total

const ALPHA_TEST_TILE = { is_unit_completed: true, key: "alpha.test", title: "章末テスト：alpha", unit_title: "alpha の章", was_stranded: false }

const ALPHA_TWO_TILE = { is_unit_completed: false, key: "alpha.two", title: "alpha.two の名前", unit_title: "alpha の章", was_stranded: false }

const UNIT_COMPLETED_XP = { amount: 20, count: 1, kind: "unit_completed" }

const CONCURRENT_CASES = (["節の完了から", "採点から"] as const).flatMap((order) => [1, 2, 3, 4, 5].map((round) => [order, round] as const))

beforeEach(async () => {
  await cleanupTestData()
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/grammar-progress/tests/:chapter_key", () => {
  describe("正常系", () => {
    it("初めての採点に、中身の順の結果・合格・完了の 10 + 正解 × 2 の XP を返し、採点の行と完了の行を入れる", async () => {
      const { token, user } = await createTestUser()

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7, { answers: [...buildAnswers(7)].reverse() }))

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        best_correct_count: 7,
        correct_count: 7,
        exercise_count: 10,
        is_best_passed: true,
        is_first_submission: true,
        is_passed: true,
        results: EXERCISE_KEYS.map((key, index) => ({
          answer: { choice_index: index < 7 ? 0 : 1, type: "choice" },
          exercise_key: key,
          result: {
            correct_answer: { choice_index: 0, type: "choice" },
            explanation_ja: `${key} の解説`,
            is_correct: index < 7,
            mistake_ja: `${key} のよくある間違い`,
            other_answers: [],
          },
        })),
        rewards: {
          level_up: 2,
          path: { completed_tiles: [] },
          streak: { current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] },
          weekly_mission: null,
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "grammar_test_completed" },
              { amount: 14, count: 7, kind: "grammar_test_correct_answers" },
            ],
            earned: 24,
          },
        },
      })
      const rows = await selectTestRows(user.id)
      expect(rows).toMatchObject([{ activeSeconds: 412, correctCount: 7, exerciseCount: 10, exerciseKey: null, isCorrect: null, sectionKey: "alpha.test" }])
      expect(await selectTestProgress(user.id)).toMatchObject({
        completedActivityId: rows[0].id,
        completedAt: expect.any(Date),
        correctCount: 7,
        exerciseCount: 10,
      })
    })

    it("節のマスを埋めた後に現在地の章末テストを採点すると（0 問正解でも）、マスを埋めてユニットを終え、XP の内訳の最後に unit_completed を足す", async () => {
      const { token, user } = await createTestUser()
      await completeSectionWithCorrectAnswers(app, token, "alpha.one")
      await completeSectionWithCorrectAnswers(app, token, "alpha.two")
      const xpBefore = await getXpTotal(token)

      const res = await submitGrammarTest(token, buildSubmitRequestBody(0))

      expect(res.status).toBe(200)
      /**
       * 節 2 つの 20 XP（11 + 9。Lv 2）に、ユニットの完了を含む 30 XP を足して 50 XP になり、Lv 3 の境目にちょうど届く
       */
      expect(res.body.rewards).toEqual({
        level_up: 3,
        path: { completed_tiles: [ALPHA_TEST_TILE] },
        streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
        weekly_mission: null,
        xp: { breakdown: [{ amount: 10, count: 1, kind: "grammar_test_completed" }, UNIT_COMPLETED_XP], earned: 30 },
      })
      expect(await countPathRows(user.id)).toBe(3)
      expect((await fetchLearningPath(token)).body).toMatchObject({ current_tile_key: null, is_completed: true })
      expect(await getXpTotal(token)).toBe(xpBefore + 10 + 20)
    })

    it("マスを持たずに終えていた節（M3-7b の前の完了）は、まだ現在地でない章末テストの採点で続けて埋まり、採点の報酬に入る", async () => {
      const { token, user } = await createTestUser()
      await completeSectionWithCorrectAnswers(app, token, "alpha.one")
      await testDb.delete(learningPathCompletions).where(eq(learningPathCompletions.userId, user.id))

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7))

      expect(res.body.rewards.path).toEqual({
        completed_tiles: [{ is_unit_completed: false, key: "alpha.one", title: "alpha.one の名前", unit_title: "alpha の章", was_stranded: false }],
      })
      expect(await testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, user.id))).toMatchObject([
        { grammarActivityId: null, tileKey: "alpha.one" },
      ])
      expect((await fetchLearningPath(token)).body.current_tile_key).toBe("alpha.two")
    })

    it("同じ body を 2 回送っても同じ返事で、採点の行は 1 つ（E4）", async () => {
      const { token, user } = await createTestUser()
      const body = buildSubmitRequestBody(7)

      const first = await submitGrammarTest(token, body)
      const second = await submitGrammarTest(token, body)

      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(await selectTestRows(user.id)).toHaveLength(1)
    })

    it.each(CONCURRENT_CASES)(
      "最後の節の完了と章末テストの採点を同じ時刻に同時に送っても（%s・%i 回目）、マスとユニットの完了は 2 つの報酬のちょうど 1 つに出て、再送は 1 回目と同じ返事",
      async (order) => {
        const { token, user } = await createTestUser()
        await completeSectionWithCorrectAnswers(app, token, "alpha.one")
        await answerSectionCorrectly(app, token, "alpha.two")
        const xpBefore = await getXpTotal(token)
        const completeBody = { active_seconds: 20, client_activity_id: crypto.randomUUID() }
        const testBody = buildSubmitRequestBody(7)
        /**
         * 2 つの Controller の now を同じミリ秒にする（数ミリ秒以内に届いたときのいちばん近い場合）
         */
        vi.useFakeTimers({ toFake: ["Date"] })

        const [completed, submitted] = order === "節の完了から"
          ? await Promise.all([completeAlphaTwo(token, completeBody), submitGrammarTest(token, testBody)])
          : await Promise.all([submitGrammarTest(token, testBody), completeAlphaTwo(token, completeBody)]).then(([test, complete]) => [complete, test])
        const completedAgain = await completeAlphaTwo(token, completeBody)
        const submittedAgain = await submitGrammarTest(token, testBody)

        expect([completed.status, submitted.status]).toEqual([200, 200])
        const rewardsList = [completed.body.rewards, submitted.body.rewards]
        expect(rewardsList.flatMap((rewards) => rewards.xp.breakdown).filter((item: { kind: string }) => item.kind === "unit_completed")).toEqual([UNIT_COMPLETED_XP])
        expect(
          rewardsList.flatMap((rewards) => rewards.path.completed_tiles).sort((left: { key: string }, right: { key: string }) => left.key.localeCompare(right.key)),
        ).toEqual([ALPHA_TEST_TILE, ALPHA_TWO_TILE])
        expect(completedAgain.body).toEqual(completed.body)
        expect(submittedAgain.body).toEqual(submitted.body)
        expect(await countPathRows(user.id)).toBe(3)
        expect((await fetchLearningPath(token)).body).toMatchObject({ current_tile_key: null, is_completed: true })
        expect(await getXpTotal(token)).toBe(xpBefore + completed.body.rewards.xp.earned + submitted.body.rewards.xp.earned)
      },
    )

    it("2 回目で上回ると最高点と伸びの XP、completed_at は 1 回目のまま。下回ると最高点と最高点の合格は前のままで XP 0", async () => {
      const { token, user } = await createTestUser()
      await submitGrammarTest(token, buildSubmitRequestBody(7))
      const completedAt = (await selectTestProgress(user.id)).completedAt

      const higher = await submitGrammarTest(token, buildSubmitRequestBody(8))
      const lower = await submitGrammarTest(token, buildSubmitRequestBody(5))

      expect(higher.body).toMatchObject({ best_correct_count: 8, correct_count: 8, is_first_submission: false, rewards: { xp: { breakdown: [{ amount: 2, count: 1, kind: "grammar_test_correct_answers" }], earned: 2 } } })
      expect(lower.body).toMatchObject({ best_correct_count: 8, correct_count: 5, is_best_passed: true, is_first_submission: false, is_passed: false, rewards: { xp: { breakdown: [], earned: 0 } } })
      expect(await selectTestProgress(user.id)).toMatchObject({ completedAt, correctCount: 8 })
    })

    it.each([
      [7, true],
      [6, false],
    ])("10 問中 %i 問の正解の合格は %s（70% ちょうどは合格の境界値）", async (correctCount, isPassed) => {
      const { token } = await createTestUser()

      const res = await submitGrammarTest(token, buildSubmitRequestBody(correctCount))

      expect(res.body).toMatchObject({ is_best_passed: isPassed, is_passed: isPassed })
    })

    it("active_seconds の 1,801 秒は 1,800 秒で保存する（境界値）", async () => {
      const { token, user } = await createTestUser()

      await submitGrammarTest(token, buildSubmitRequestBody(7, { active_seconds: 1801 }))

      expect(await selectTestRows(user.id)).toMatchObject([{ activeSeconds: 1800 }])
    })

    it("採点の後の統計の XP に、完了の 10 と最高点 × 2 が入る", async () => {
      const { token } = await createTestUser()
      await submitGrammarTest(token, buildSubmitRequestBody(7))
      await submitGrammarTest(token, buildSubmitRequestBody(9))
      await submitGrammarTest(token, buildSubmitRequestBody(4))

      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(stats.body.xp.total).toBe(10 + 9 * 2)
    })
  })

  describe("異常系", () => {
    it("現在地が節のうちに採点してもマスは埋まらず、後で節を埋めて現在地が章末テストに来た活動（節の完了）で続けて埋まる", async () => {
      const { token, user } = await createTestUser()

      const early = await submitGrammarTest(token, buildSubmitRequestBody(7))
      await completeSectionWithCorrectAnswers(app, token, "alpha.one")
      const last = await completeSectionWithCorrectAnswers(app, token, "alpha.two")

      expect(early.body.rewards.path).toEqual({ completed_tiles: [] })
      expect(last.body.rewards).toMatchObject({
        path: { completed_tiles: [{ is_unit_completed: false, key: "alpha.two", title: "alpha.two の名前", unit_title: "alpha の章", was_stranded: false }, ALPHA_TEST_TILE] },
        xp: { breakdown: [{ kind: "grammar_section_completed" }, { kind: "grammar_section_correct_answers" }, UNIT_COMPLETED_XP] },
      })
      expect(await countPathRows(user.id)).toBe(3)
      expect((await fetchLearningPath(token)).body.is_completed).toBe(true)
    })

    it.each([
      ["足りない設問", buildAnswers(10).slice(1), [{ code: "missing_exercise", path: ["answers"] }]],
      ["知らない設問", [...buildAnswers(10), { answer: { choice_index: 0, type: "choice" }, exercise_key: "nothing" }], [{ code: "unknown_exercise", path: ["answers", 10] }]],
      ["同じ設問が 2 つ", [...buildAnswers(10), buildAnswers(10)[0]], [{ code: "duplicate_exercise", path: ["answers", 10] }]],
      ["形式が設問と違う", [{ answer: { text: "is called", type: "fill_blank" }, exercise_key: "q-1" }, ...buildAnswers(10).slice(1)], [{ code: "invalid_answer", path: ["answers", 0] }]],
    ])("%s なら 400 と details の code と path で、何も記録しない", async (_label, answers, details) => {
      const { token, user } = await createTestUser()

      const res = await submitGrammarTest(token, buildSubmitRequestBody(0, { answers }))

      expect(res.status).toBe(400)
      expect(res.body.details.map(({ code, path }: { code: string; path: unknown }) => ({ code, path }))).toEqual(details)
      expect(await selectTestRows(user.id)).toHaveLength(0)
    })

    it.each([
      ["client_activity_id が UUID でない", buildSubmitRequestBody(7, { client_activity_id: "not-uuid" }), "alpha"],
      ["active_seconds が負", buildSubmitRequestBody(7, { active_seconds: -1 }), "alpha"],
      ["answers が空", buildSubmitRequestBody(7, { answers: [] }), "alpha"],
      ["章のキーの形が違う", buildSubmitRequestBody(7), "Alpha"],
    ])("%s なら 400", async (_label, body, chapterKey) => {
      const { token } = await createTestUser()

      const res = await submitGrammarTest(token, body, chapterKey)

      expect(res.status).toBe(400)
    })

    it.each([
      ["下書きの章", "beta"],
      ["無い章", "nothing"],
    ])("%s なら 404", async (_label, chapterKey) => {
      const { token } = await createTestUser()

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7), chapterKey)

      expect(res.status).toBe(404)
    })

    it("同じ client_activity_id が確認問題の答えに使われていると 409 で、採点を記録しない", async () => {
      const { token, user } = await createTestUser()
      const clientActivityId = crypto.randomUUID()
      await request(app)
        .post("/api/grammar-progress/sections/alpha.one/answers")
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 30, answer: { choice_index: 0, type: "choice" }, client_activity_id: clientActivityId, exercise_key: "alpha-choice" })

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7, { client_activity_id: clientActivityId }))

      expect(res.status).toBe(409)
      expect(await selectTestRows(user.id)).toHaveLength(0)
    })

    it("トークンが無ければ 401", async () => {
      const res = await request(app).post("/api/grammar-progress/tests/alpha").send(buildSubmitRequestBody(7))

      expect(res.status).toBe(401)
    })
  })
})

describe("POST /api/grammar-progress/tests/:chapter_key（週のミッション）", () => {
  describe("正常系", () => {
    it("予定のあるユーザーの今週の最初の採点で週のミッションの行を作り、文法の課題は残り 2 つ（alpha.one と alpha.two）+ 今週の 1 つまでにする", async () => {
      const { token, user } = await createTestUser()
      await insertUserGoal(user.id)

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7))

      expect(res.status).toBe(200)
      expect(res.body.rewards.weekly_mission).toBeNull()
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedAt: null,
        grammarTarget: 2,
        readingTarget: 2,
        vocabularyTarget: 20,
        weekStart: getWeekRange(formatToday(user.timezone)).start,
      }])
    })

    it("課題の残りが文法 1 つなら、その採点で達成し、報酬の weekly_mission で救済が増えたことを返す", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertUserGoal(user.id)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 1, reading: 1, vocabulary: 1 })
      await insertReadPassage(user.id, `${today}T03:00:00.000Z`)
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { studyDate: today })
      const body = buildSubmitRequestBody(7)

      const res = await submitGrammarTest(token, body)

      expect(res.status).toBe(200)
      expect(res.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{ completedActivityKey: `grammar_test_submission:${body.client_activity_id}` }])
    })
  })

  describe("異常系", () => {
    it("予定の無いユーザーの採点では、週のミッションの行を作らない", async () => {
      const { token, user } = await createTestUser()

      const res = await submitGrammarTest(token, buildSubmitRequestBody(7))

      expect(res.status).toBe(200)
      expect(await selectWeeklyMissions(user.id)).toEqual([])
    })
  })
})
