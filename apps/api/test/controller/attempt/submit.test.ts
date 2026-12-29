import request from "supertest"

import { SUBMIT_ATTEMPT_MAX_WORD_LENGTH, SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS } from "@repo/api-schema"
import { attemptAnswers, attemptWordLookups, dictionaryEntries, eq, learningPathCompletions, readingAttempts, streakRescues, users } from "@repo/db"
import { addDaysToDate, getWeekRange, MAX_QUESTIONS_PER_PASSAGE } from "@repo/domain"

import { UserStatsController } from "../../../src/controller/user/stats"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { userRouter } from "../../../src/routes/user-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createSubmittedAttempt, insertUserGoal } from "../../fixture/learning-record"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { PASSAGE_BLOCKS, QUESTION_ITEMS } from "../../fixture/passage-content"
import { insertVocabularyCard, insertVocabularyReview } from "../../fixture/vocabulary"
import { insertWeeklyMission, selectWeeklyMissions } from "../../fixture/weekly-mission"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

import { createAttemptSubmitController } from "./submit-controller"

const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
const userRepository = new DrizzleUserRepository(testDb)

const app = createTestApp()

app.use(
  "/api/attempt",
  attemptRouter({
    submit: createAttemptSubmitController(),
  }),
)
/**
 * 提出を 2 回送ったときに XP の累計が 1 回分だけ増えることを、累計を返す API で確かめる
 */
app.use(
  "/api/user",
  userRouter({ stats: new UserStatsController(
    {
      grammarContentRepository: new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false }),
      grammarProgressRepository: new DrizzleGrammarProgressRepository(testDb),
      learningRecordRepository,
      streakRescueRepository,
      userGoalRepository: new DrizzleUserGoalRepository(testDb),
      userRepository,
      userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
      weeklyMissionRepository: new DrizzleWeeklyMissionRepository(testDb),
    },
    { promoProUntil: null },
  ) }),
)
attachUnhandledExceptionHandler(app)

const COMMIT_SHA = "3f9c2a1b4d5e6f708192a3b4c5d6e7f809102a3b"
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * 根拠のセグメントの範囲（用語集を全件使って分割したとき。test/service/attempt-service/fixtures.ts の EXPECTED_EVIDENCES と同じ）
 */
const EXPECTED_EVIDENCES = [
  { block_index: 1, quote: "Effects are an escape hatch from the React paradigm.", segment_end: 31, segment_start: 15 },
  { block_index: 2, quote: "it belongs in an event handler, not in an Effect", segment_end: 45, segment_start: 25 },
  { block_index: 1, quote: "Effects are an escape hatch", segment_end: 22, segment_start: 15 },
]

/**
 * 設問・用語集つきの公開中の問題と、ログインしたユーザーの開始から 10 分たった挑戦中を入れる
 */
const setupAttempt = async (attemptOverrides: Partial<typeof readingAttempts.$inferInsert> = {}) => {
  const generated = await insertGeneratedPassage({ publishedAt: new Date("2026-10-12T03:00:00.000Z"), status: "published" })
  const { token, user } = await createTestUser()
  const startedAt = new Date(Date.now() - 10 * 60 * 1000)
  const attempt = await insertReadingAttempt(generated.passage.id, { startedAt, userId: user.id, ...attemptOverrides })
  return { ...generated, attempt, startedAt, token, user }
}

/**
 * 挑戦の提出のリクエストのボディを作る。設問 1 は正解（B）、設問 2 は不正解（A）、設問 3 は未回答で、調べた単語は用語集 1 件・辞書 2 件（同じ effect を 2 回）
 */
const buildRequestBody = (questionIds: number[], glossaryEntryId: number) => ({
  active_seconds: 150,
  answers: [
    { question_id: questionIds[0], selected_choice_index: 1 },
    { question_id: questionIds[1], selected_choice_index: 0 },
  ],
  listened_block_count: 3,
  translated_block_count: 2,
  translated_question_count: 1,
  word_lookups: [
    { glossary_entry_id: glossaryEntryId, lemma: "stay in sync with", source: "glossary", surface: "stay in sync with" },
    { glossary_entry_id: null, lemma: "Effect", source: "dictionary", surface: "Effects" },
    { glossary_entry_id: null, lemma: "effect", source: "dictionary", surface: "Effect" },
  ],
})

/**
 * 挑戦の行（`reading_attempts` テーブル）を id で読む。無ければ undefined を返す
 */
const selectAttempt = async (id: number) => {
  const [row] = await testDb.select().from(readingAttempts).where(eq(readingAttempts.id, id))
  return row
}

/**
 * 挑戦の回答の行（`attempt_answers` テーブル）を id の順に読む
 */
const selectAnswers = async (attemptId: number) =>
  testDb.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId)).orderBy(attemptAnswers.id)

/**
 * 挑戦で調べた単語の行（`attempt_word_lookups` テーブル）を id の順に読む
 */
const selectWordLookups = async (attemptId: number) =>
  testDb.select().from(attemptWordLookups).where(eq(attemptWordLookups.attemptId, attemptId)).orderBy(attemptWordLookups.id)

/**
 * ユーザーの学習パスの埋めたマスの行（`learning_path_completions` テーブル）を id の順に読む
 */
const selectPathCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

beforeEach(async () => {
  await cleanupTestData()
  await testDb.insert(dictionaryEntries).values({ headword: "effect", meaningJa: "『結果』,結末 / 効果" })
})

afterEach(() => {
  vi.useRealTimers()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("POST /api/attempt/:id/submit", () => {
  describe("正常系", () => {
    it("200 で正解・解説・根拠の範囲・読む速さ・調べた単語の意味（用語集と辞書）を含む結果を返す", async () => {
      const { attempt, glossary, passage, questions, startedAt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        id: attempt.id,
        attribution: {
          commit_sha: COMMIT_SHA,
          license_spdx: "CC-BY-4.0",
          license_url: "https://github.com/reactjs/react.dev/blob/main/LICENSE-DOCS.md",
          page_url: "https://react.dev/learn/synchronizing-with-effects",
          permalink_url: expect.stringMatching(
            new RegExp(`^https://github\\.com/reactjs/react\\.dev-\\d+/blob/${COMMIT_SHA}/src/content/learn/synchronizing-with-effects\\.md$`),
          ),
          retrieved_at: "2026-10-10T03:00:00.000Z",
          source_kind: "docs",
          source_name: "React 公式ドキュメント",
        },
        blocks: PASSAGE_BLOCKS.map((block, index) => ({
          lang: block.lang ?? null,
          paragraph_number: [null, 1, 2, null, 3][index],
          segments: expect.any(Array),
          text: block.text,
          translation_ja: block.type === "code" ? null : block.translationJa,
          type: block.type,
        })),
        correct_count: 1,
        elapsed_seconds: 150,
        glossary: glossary.map((entry) => ({
          id: entry.id,
          lemma: entry.lemma,
          meaning_ja: entry.meaningJa,
          note_ja: entry.noteJa,
          part_of_speech: entry.partOfSpeech,
          surface: entry.surface,
        })),
        is_overtime: false,
        listened_block_count: 3,
        passage: { id: passage.id, difficulty: 2, is_published: true, title: "Synchronizing with Effects", word_count: 60 },
        question_count: 3,
        questions: questions.map((question, index) => ({
          id: question.id,
          choices: QUESTION_ITEMS[index]?.choices,
          choices_ja: QUESTION_ITEMS[index]?.choicesJa,
          correct_choice_index: QUESTION_ITEMS[index]?.correctChoiceIndex,
          evidence: EXPECTED_EVIDENCES[index],
          explanation_ja: QUESTION_ITEMS[index]?.explanationJa,
          is_answer_key_changed: false,
          is_correct: index === 0,
          order_index: index,
          prompt: QUESTION_ITEMS[index]?.prompt,
          prompt_ja: QUESTION_ITEMS[index]?.promptJa,
          selected_choice_index: [1, 0, null][index],
          type: QUESTION_ITEMS[index]?.type,
        })),
        rewards: {
          level_up: null,
          path: { completed_tiles: [] },
          streak: { current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] },
          weekly_mission: null,
          xp: {
            breakdown: [
              { amount: 10, count: 1, kind: "reading_first_submission" },
              { amount: 5, count: 1, kind: "reading_correct_answers" },
            ],
            earned: 15,
          },
        },
        started_at: startedAt.toISOString(),
        status: "submitted",
        study_date: formatToday("Asia/Tokyo"),
        submitted_at: expect.any(String),
        time_limit_seconds: 180,
        translated_block_count: 2,
        translated_question_count: 1,
        word_lookup_count: 3,
        word_lookups: [
          {
            lemma: "stay in sync with",
            meaning_ja: "〜と同期した状態を保つ",
            short_meaning_ja: "〜と同期した状態を保つ",
            source: "glossary",
            surface: "stay in sync with",
          },
          { lemma: "effect", meaning_ja: "『結果』,結末 / 効果", short_meaning_ja: "結果、効果", source: "dictionary", surface: "Effects" },
        ],
        words_per_minute: 24,
      })
      expect(Math.abs(new Date(res.body.submitted_at).getTime() - Date.now())).toBeLessThan(5000)
      const segmentGlossaryIds = res.body.blocks.flatMap((block: { segments: { glossary_entry_id?: number }[] }) =>
        block.segments.flatMap((segment) => segment.glossary_entry_id ?? []),
      )
      expect(segmentGlossaryIds).toEqual(glossary.map((entry) => entry.id))
    })

    it("挑戦を submitted にして採点結果・時間・study_date・件数を保存し、全設問の回答と調べた単語を保存する", async () => {
      const { attempt, glossary, passage, questions, token, user } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(await selectAttempt(attempt.id)).toMatchObject({
        correctCount: 1,
        elapsedSeconds: 150,
        isOvertime: false,
        listenedBlockCount: 3,
        questionCount: 3,
        status: "submitted",
        studyDate: formatToday("Asia/Tokyo"),
        submittedAt: new Date(res.body.submitted_at),
        translatedBlockCount: 2,
        translatedQuestionCount: 1,
        wordLookupCount: 3,
      })
      const answers = await selectAnswers(attempt.id)
      expect(answers).toHaveLength(3)
      expect(answers).toMatchObject([
        { isCorrect: true, questionId: questions[0].id, selectedChoiceIndex: 1 },
        { isCorrect: false, questionId: questions[1].id, selectedChoiceIndex: 0 },
        { isCorrect: false, questionId: questions[2].id, selectedChoiceIndex: null },
      ])
      const common = { attemptId: attempt.id, passageId: passage.id, userId: user.id }
      expect(await selectWordLookups(attempt.id)).toMatchObject([
        { ...common, glossaryEntryId: glossary[0].id, lemma: "stay in sync with", source: "glossary", surface: "stay in sync with" },
        { ...common, glossaryEntryId: null, lemma: "effect", source: "dictionary", surface: "Effects" },
        { ...common, glossaryEntryId: null, lemma: "effect", source: "dictionary", surface: "Effect" },
      ])
    })

    it.each([
      ["2 なら 2", 2, 2],
      ["code 以外のブロック数（4）ちょうどはそのまま（境界値）", 4, 4],
      ["code 以外のブロック数（4）より大きければ 4 に切り詰める", 5, 4],
      ["0 なら 0", 0, 0],
    ])("listened_block_count が %s を保存して結果に返す", async (_label, listenedBlockCount, expected) => {
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], listened_block_count: listenedBlockCount, translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.listened_block_count).toBe(expected)
      expect(await selectAttempt(attempt.id)).toMatchObject({ listenedBlockCount: expected, status: "submitted" })
    })

    it("調べた単語の辞書の語が技術の文脈の短い意味の表にある語（switch）なら、short_meaning_ja は表の訳、meaning_ja は辞書の全文のまま", async () => {
      const switchMeaningJa = "(特にむち打ち用の)『しなやかな小枝』(棒) / (しなやかな小枝・棒などで)むち打つこと / (電気の)『スイッチ』,開閉器"
      await testDb.insert(dictionaryEntries).values({ headword: "switch", meaningJa: switchMeaningJa })
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          active_seconds: 10,
          answers: [],
          translated_block_count: 0,
          word_lookups: [{ glossary_entry_id: null, lemma: "switch", source: "dictionary", surface: "switches" }],
        })

      expect(res.status).toBe(200)
      expect(res.body.word_lookups).toEqual([
        { lemma: "switch", meaning_ja: switchMeaningJa, short_meaning_ja: "切り替える、スイッチ", source: "dictionary", surface: "switches" },
      ])
    })

    it("listened_block_count を省略すると 0 として保存する（送ってこない古いアプリ）", async () => {
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.listened_block_count).toBe(0)
      expect(await selectAttempt(attempt.id)).toMatchObject({ listenedBlockCount: 0, status: "submitted" })
    })

    it.each([
      ["2 なら 2", 2, 2],
      ["設問の数（3）ちょうどはそのまま（境界値）", 3, 3],
      ["設問の数（3）より大きければ 3 に切り詰める", 4, 3],
      ["0 なら 0", 0, 0],
    ])("translated_question_count が %s を保存して結果に返す", async (_label, translatedQuestionCount, expected) => {
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, translated_question_count: translatedQuestionCount, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.translated_question_count).toBe(expected)
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "submitted", translatedQuestionCount: expected })
    })

    it("translated_question_count を省略すると 0 として保存する（送ってこない古いアプリ）", async () => {
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.translated_question_count).toBe(0)
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "submitted", translatedQuestionCount: 0 })
    })

    it("study_date はユーザーのタイムゾーンの日付にする", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      await testDb.update(users).set({ timezone: "America/Los_Angeles" }).where(eq(users.id, user.id))

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(res.body.study_date).toBe(formatToday("America/Los_Angeles"))
      expect(await selectAttempt(attempt.id)).toMatchObject({ studyDate: formatToday("America/Los_Angeles") })
    })

    it("active_seconds を壁時計より大きく送ると、開始からの経過秒数に切り詰める", async () => {
      const { attempt, token } = await setupAttempt({ startedAt: new Date(Date.now() - 100 * 1000) })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 5000, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.elapsed_seconds).toBeGreaterThanOrEqual(100)
      expect(res.body.elapsed_seconds).toBeLessThan(110)
      expect(res.body.is_overtime).toBe(false)
      expect(await selectAttempt(attempt.id)).toMatchObject({ elapsedSeconds: res.body.elapsed_seconds })
    })

    it("制限時間ちょうどは超過ではなく、1 秒超えると超過になる（境界値。制限時間は開始時点の値）", async () => {
      const exact = await setupAttempt({ timeLimitSeconds: 150 })
      const over = await setupAttempt({ timeLimitSeconds: 149 })
      const body = { active_seconds: 150, answers: [], translated_block_count: 0, word_lookups: [] }

      const exactRes = await request(app).post(`/api/attempt/${exact.attempt.id}/submit`).set("Authorization", `Bearer ${exact.token}`).send(body)
      const overRes = await request(app).post(`/api/attempt/${over.attempt.id}/submit`).set("Authorization", `Bearer ${over.token}`).send(body)

      expect(exactRes.status).toBe(200)
      expect(exactRes.body).toMatchObject({ elapsed_seconds: 150, is_overtime: false, time_limit_seconds: 150 })
      expect(overRes.status).toBe(200)
      expect(overRes.body).toMatchObject({ elapsed_seconds: 150, is_overtime: true, time_limit_seconds: 149 })
    })

    it("開始から 23:59:59 の挑戦は提出できる（境界値）", async () => {
      /**
       * 境目を実時間で作ると、挑戦を入れてから api が今の時刻を読むまでの時間だけ期限に近づき、1 秒かかると落ちるので、Date だけを止める（タイマーは動かす）
       */
      vi.useFakeTimers({ toFake: ["Date"] })
      const { attempt, token } = await setupAttempt({ startedAt: new Date(Date.now() - DAY_MS + 1000) })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 300, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(await selectAttempt(attempt.id)).toMatchObject({ elapsedSeconds: 300, status: "submitted" })
    })

    it("冪等: 回答を変えて 2 回目を送っても 200 で 1 回目と同じ結果を返し、DB の行は増えも変わりもしない", async () => {
      const { attempt, glossary, questions, token } = await setupAttempt()
      const questionIds = questions.map((question) => question.id)
      const first = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questionIds, glossary[0].id))
      const rowAfterFirst = await selectAttempt(attempt.id)

      const second = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          active_seconds: 10,
          answers: questionIds.map((questionId) => ({ question_id: questionId, selected_choice_index: 3 })),
          translated_block_count: 0,
          word_lookups: [],
        })

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(await selectAttempt(attempt.id)).toEqual(rowAfterFirst)
      expect(await selectAnswers(attempt.id)).toHaveLength(3)
      expect(await selectWordLookups(attempt.id)).toHaveLength(3)
    })

    it("冪等: 同じ挑戦を同じ内容で 2 回提出しても rewards は同じで、XP の累計は 1 回分だけ増える", async () => {
      const { attempt, glossary, questions, token } = await setupAttempt()
      const body = buildRequestBody(questions.map((question) => question.id), glossary[0].id)
      const before = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      const first = await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)
      const afterFirst = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)
      const second = await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)
      const afterSecond = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body.rewards).toEqual(first.body.rewards)
      expect(first.body.rewards.xp.earned).toBe(15)
      expect(before.body.xp).toEqual({ level: { current: 1, progress_xp: 0, remaining_xp: 20 }, this_week: 0, total: 0 })
      expect(afterFirst.body.xp).toEqual({ level: { current: 1, progress_xp: 15, remaining_xp: 5 }, this_week: 15, total: 15 })
      expect(afterSecond.body.xp).toEqual(afterFirst.body.xp)
    })

    it("読解の提出では learning_path_completions に行が増えず、rewards.path.completed_tiles は空の配列（2 回送っても）", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      const body = buildRequestBody(questions.map((question) => question.id), glossary[0].id)

      const first = await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)
      const second = await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)

      expect(first.status).toBe(200)
      expect(first.body.rewards.path).toEqual({ completed_tiles: [] })
      expect(second.body.rewards.path).toEqual({ completed_tiles: [] })
      expect(await selectPathCompletions(user.id)).toEqual([])
    })

    it("解いたことのある問題を解き直すと解き直しの XP になり、前の日に学んでいれば連続日数が続く", async () => {
      const { attempt, glossary, passage, questions, token, user } = await setupAttempt()
      const questionIds = questions.map((question) => question.id)
      const yesterday = addDaysToDate(formatToday("Asia/Tokyo"), -1)
      await createSubmittedAttempt({ passageId: passage.id, questionIds, studyDate: yesterday, userId: user.id })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questionIds, glossary[0].id))

      expect(res.status).toBe(200)
      expect(res.body.rewards).toEqual({
        level_up: null,
        path: { completed_tiles: [] },
        streak: { current: 2, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] },
        weekly_mission: null,
        xp: {
          breakdown: [
            { amount: 5, count: 1, kind: "reading_repeat_submission" },
            { amount: 2, count: 1, kind: "reading_correct_answers" },
          ],
          earned: 7,
        },
      })
    })

    it("同時に 2 回送っても両方 200 で同じ結果を返し、回答の行は 1 組だけ", async () => {
      const { attempt, glossary, questions, token } = await setupAttempt()
      const body = buildRequestBody(questions.map((question) => question.id), glossary[0].id)

      const [first, second] = await Promise.all([
        request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body),
        request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body),
      ])

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(await selectAnswers(attempt.id)).toHaveLength(3)
      expect(await selectWordLookups(attempt.id)).toHaveLength(3)
    })
  })

  describe("異常系", () => {
    it("Authorization ヘッダが無ければ 401 を返す", async () => {
      const res = await request(app).post("/api/attempt/1/submit").send({})

      expect(res.status).toBe(401)
    })

    it("ユーザーを削除した後の access token なら 401 を返す", async () => {
      const { attempt, token, user } = await setupAttempt()
      await testDb.delete(users).where(eq(users.id, user.id))

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(401)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 401 })
    })

    it("他人の挑戦なら 404 を返し、その挑戦を変えない", async () => {
      const { attempt } = await setupAttempt()
      const { token } = await createTestUser()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 404 })
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "in_progress" })
    })

    it("開始から 24 時間たった挑戦は 409 を返し、DB を expired にする（境界値）", async () => {
      const { attempt, token } = await setupAttempt({ startedAt: new Date(Date.now() - DAY_MS) })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(409)
      expect(res.body).toEqual({ error: expect.any(String), status_code: 409 })
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "expired", submittedAt: null })
      expect(await selectAnswers(attempt.id)).toEqual([])
    })

    it("同じ question_id が 2 回あれば 400 で原因の場所を返し、何も保存しない", async () => {
      const { attempt, questions, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          active_seconds: 10,
          answers: [
            { question_id: questions[0].id, selected_choice_index: 1 },
            { question_id: questions[0].id, selected_choice_index: 2 },
          ],
          translated_block_count: 0,
          word_lookups: [],
        })

      expect(res.status).toBe(400)
      expect(res.body.details).toEqual([{ code: "duplicate_question", message: expect.any(String), path: ["answers", 1, "question_id"] }])
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "in_progress" })
      expect(await selectAnswers(attempt.id)).toEqual([])
    })

    it.each([
      ["selected_choice_index が 4", { answers: [{ question_id: 1, selected_choice_index: 4 }] }],
      ["question_id が DB の integer の上限を超える", { answers: [{ question_id: 2147483648, selected_choice_index: 0 }] }],
      ["active_seconds が負", { active_seconds: -1 }],
      ["active_seconds が小数", { active_seconds: 1.5 }],
      ["listened_block_count が負", { listened_block_count: -1 }],
      ["listened_block_count が小数", { listened_block_count: 1.5 }],
      ["source が glossary なのに glossary_entry_id が null", {
        word_lookups: [{ glossary_entry_id: null, lemma: "x", source: "glossary", surface: "x" }],
      }],
      ["source が dictionary なのに glossary_entry_id がある", {
        word_lookups: [{ glossary_entry_id: 1, lemma: "x", source: "dictionary", surface: "x" }],
      }],
      ["lemma が空白だけ", { word_lookups: [{ glossary_entry_id: null, lemma: "  ", source: "dictionary", surface: "x" }] }],
      ["answers が設問数の上限より多い", {
        answers: Array.from({ length: MAX_QUESTIONS_PER_PASSAGE + 1 }, (_, index) => ({ question_id: index + 1, selected_choice_index: 0 })),
      }],
      ["word_lookups が上限より多い", {
        word_lookups: Array.from({ length: SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS + 1 }, () => ({
          glossary_entry_id: null,
          lemma: "x",
          source: "dictionary",
          surface: "x",
        })),
      }],
      ["surface が長さの上限より長い", {
        word_lookups: [{ glossary_entry_id: null, lemma: "x", source: "dictionary", surface: "x".repeat(SUBMIT_ATTEMPT_MAX_WORD_LENGTH + 1) }],
      }],
    ])("%sなら 400 を返す", async (_label, overrides) => {
      const { attempt, token } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [], ...overrides })

      expect(res.status).toBe(400)
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "in_progress" })
    })

    it("id が数値でなければ 400 を返す", async () => {
      const { token } = await createTestUser()

      const res = await request(app)
        .post("/api/attempt/abc/submit")
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 10, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(400)
    })
  })
})

describe("POST /api/attempt/:id/submit（週のミッション）", () => {
  describe("正常系", () => {
    it("予定のあるユーザーの今週の最初の提出で、その時の予定から課題の数を決めて週のミッションの行を作る（未達成のまま。報酬の weekly_mission は null）", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      await insertUserGoal(user.id)

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(res.body.rewards.weekly_mission).toBeNull()
      /**
       * 月・水・金に 30 分（週 90 分）で段 2。文法の残りは fixture の節 2 つと章末テストの 3 つ
       */
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedActivityKey: null,
        completedAt: null,
        grammarTarget: 2,
        readingTarget: 2,
        rescueEarned: false,
        vocabularyTarget: 20,
        weekStart: getWeekRange(formatToday(user.timezone)).start,
      }])
    })

    it("課題の残りが読解 1 つなら、その提出で達成を書き、`weekly_mission` の救済を 1 つ増やす（連続日数の報酬には出さず、報酬と統計の weekly_mission で知らせる）", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      await insertUserGoal(user.id)
      const today = formatToday(user.timezone)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 0, reading: 1, vocabulary: 1 })
      const card = await insertVocabularyCard(user.id, { lemma: "opt out of" })
      await insertVocabularyReview(user.id, card.id, { studyDate: today })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(res.body.rewards.streak.earned_rescue).toBe(false)
      expect(res.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)
      expect(stats.body.weekly_mission).toEqual({
        is_completed: true,
        is_reached: true,
        missions: [{ kind: "reading", progress: 1, target: 1 }, { kind: "vocabulary", progress: 1, target: 1 }],
        rescue_earned: true,
      })
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedActivityKey: `reading_submission:${attempt.id}`,
        completedAt: expect.any(Date),
        rescueEarned: true,
      }])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id)))
        .toMatchObject([{ earnedOn: today, reason: "weekly_mission", usedOn: null }])
    })
  })

  describe("異常系", () => {
    it("予定の無いユーザーの提出では、週のミッションの行を作らない", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(200)
      expect(await selectWeeklyMissions(user.id)).toEqual([])
    })
  })
})
