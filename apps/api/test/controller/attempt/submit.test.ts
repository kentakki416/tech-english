import request from "supertest"

import { SUBMIT_ATTEMPT_MAX_WORD_LENGTH, SUBMIT_ATTEMPT_MAX_WORD_LOOKUPS } from "@repo/api-schema"
import { attemptAnswers, attemptWordLookups, dictionaryEntries, eq, learningPathCompletions, passages, readingAttempts, users } from "@repo/db"
import { addDaysToDate, MAX_QUESTIONS_PER_PASSAGE } from "@repo/domain"

import { AttemptSubmitController } from "../../../src/controller/attempt/submit"
import { UserStatsController } from "../../../src/controller/user/stats"
import type { InsertLearningPathCompletionInput, LearningPathCompletion, TransactionContext } from "../../../src/repository"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageRepository } from "../../../src/repository/drizzle/passage-repository"
import { DrizzleReadingAttemptRepository } from "../../../src/repository/drizzle/reading-attempt-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { attemptRouter } from "../../../src/routes/attempt-router"
import { userRouter } from "../../../src/routes/user-router"
import { insertWarmupCompletions } from "../../fixture/learning-path"
import { createSubmittedAttempt } from "../../fixture/learning-record"
import { insertGeneratedPassage, insertReadingAttempt } from "../../fixture/passage"
import { PASSAGE_BLOCKS, QUESTION_ITEMS } from "../../fixture/passage-content"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const learningPathRepository = new DrizzleLearningPathRepository(testDb)
const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const passageRepository = new DrizzlePassageRepository(testDb)
const readingAttemptRepository = new DrizzleReadingAttemptRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)
const userRepository = new DrizzleUserRepository(testDb)
const vocabularyRepository = new DrizzleVocabularyRepository(testDb)

const buildSubmitController = (pathRepository = learningPathRepository) =>
  new AttemptSubmitController(
    pathRepository,
    learningRecordRepository,
    passageRepository,
    readingAttemptRepository,
    transactionRunner,
    userRepository,
    vocabularyRepository,
  )

const app = createTestApp()

app.use("/api/attempt", attemptRouter({ submit: buildSubmitController() }))
/**
 * 提出を 2 回送ったときに XP の累計が 1 回分だけ増えることを、累計を返す API で確かめる
 */
app.use(
  "/api/user",
  userRouter({ stats: new UserStatsController(learningRecordRepository, new DrizzleUserGoalRepository(testDb), userRepository) }),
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
 * その時点のタイムゾーンでの日付（YYYY-MM-DD。sv-SE の日付の書式は ISO 8601 と同じ）
 */
const formatToday = (timeZone: string): string => new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date())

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
 * 設問 1 は正解（B）、設問 2 は不正解（A）、設問 3 は未回答。調べた単語は用語集 1 件・辞書 2 件（同じ effect を 2 回）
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

const selectAttempt = async (id: number) => {
  const [row] = await testDb.select().from(readingAttempts).where(eq(readingAttempts.id, id))
  return row
}

const selectAnswers = async (attemptId: number) =>
  testDb.select().from(attemptAnswers).where(eq(attemptAnswers.attemptId, attemptId)).orderBy(attemptAnswers.id)

const selectWordLookups = async (attemptId: number) =>
  testDb.select().from(attemptWordLookups).where(eq(attemptWordLookups.attemptId, attemptId)).orderBy(attemptWordLookups.id)

const selectPathCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

/**
 * 新しいユーザーの最初の提出が埋めるマス
 */
const FIRST_TILE = { is_unit_completed: false, key: "warmup.reading-1", title: "読解を 1 問", unit_title: "準備運動" }

const VOCABULARY_TILE = { is_unit_completed: false, key: "warmup.vocabulary-1", title: "単語帳を 1 回", unit_title: "準備運動" }

beforeEach(async () => {
  await cleanupTestData()
  await testDb.insert(dictionaryEntries).values({ headword: "effect", meaningJa: "結果、効果" })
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
          path: { completed_tiles: [FIRST_TILE] },
          streak: { current: 1, is_first_of_day: true },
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
          { lemma: "stay in sync with", meaning_ja: "〜と同期した状態を保つ", source: "glossary", surface: "stay in sync with" },
          { lemma: "effect", meaning_ja: "結果、効果", source: "dictionary", surface: "Effects" },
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
      expect(first.body.rewards.path).toEqual({ completed_tiles: [FIRST_TILE] })
      expect(before.body.xp).toEqual({ this_week: 0, total: 0 })
      expect(afterFirst.body.xp).toEqual({ this_week: 15, total: 15 })
      expect(afterSecond.body.xp).toEqual(afterFirst.body.xp)
    })

    it("冪等: 同じ挑戦を 2 回提出しても、学習パスの埋まったマスは 1 行だけ", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      const body = buildRequestBody(questions.map((question) => question.id), glossary[0].id)

      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)
      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)

      expect(await selectPathCompletions(user.id)).toMatchObject([
        { celebratedAt: null, readingAttemptId: attempt.id, tileKey: "warmup.reading-1", tileKind: "reading", vocabularyReviewId: null },
      ])
    })

    it("2 問目の提出は、現在地が単語のマスなので学習パスを進めない", async () => {
      const { attempt, glossary, passage, questions, token, user } = await setupAttempt()
      const body = buildRequestBody(questions.map((question) => question.id), glossary[0].id)
      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)
      const secondAttempt = await insertReadingAttempt(passage.id, { startedAt: new Date(Date.now() - 60 * 1000), userId: user.id })

      const res = await request(app).post(`/api/attempt/${secondAttempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(body)

      expect(res.status).toBe(200)
      expect(res.body.rewards.path).toEqual({ completed_tiles: [] })
      expect((await selectPathCompletions(user.id)).map((row) => row.tileKey)).toEqual(["warmup.reading-1"])
    })

    it("ユニットの最後のマスを埋めた提出は、ユニットの完了と内訳の unit_completed の 20 を返し、XP の累計にも 20 が入る", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
      await insertWarmupCompletions(user.id, 4, new Date(Date.now() - 5 * 60 * 60 * 1000))

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body.rewards.path).toEqual({
        completed_tiles: [{ is_unit_completed: true, key: "warmup.reading-3", title: "仕上げの 1 問", unit_title: "準備運動" }],
      })
      expect(res.body.rewards.xp).toEqual({
        breakdown: [
          { amount: 10, count: 1, kind: "reading_first_submission" },
          { amount: 5, count: 1, kind: "reading_correct_answers" },
          { amount: 20, count: 1, kind: "unit_completed" },
        ],
        earned: 35,
      })
      expect(stats.body.xp).toEqual({ this_week: 35, total: 35 })
    })

    it("読解のマスを埋めた後、今日の単語帳の分が 0 枚なら単語のマスも同じ時刻で埋める（調べた単語も読んだ公開中の問題も無い）", async () => {
      const generated = await insertGeneratedPassage({ status: "draft" })
      const { token, user } = await createTestUser()
      const attempt = await insertReadingAttempt(generated.passage.id, { startedAt: new Date(Date.now() - 10 * 60 * 1000), userId: user.id })

      const res = await request(app)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send({ active_seconds: 60, answers: [], translated_block_count: 0, word_lookups: [] })

      expect(res.status).toBe(200)
      expect(res.body.rewards.path).toEqual({ completed_tiles: [FIRST_TILE, VOCABULARY_TILE] })
      const completions = await selectPathCompletions(user.id)
      expect(completions).toMatchObject([
        { readingAttemptId: attempt.id, tileKey: "warmup.reading-1", vocabularyReviewId: null },
        { readingAttemptId: null, tileKey: "warmup.vocabulary-1", vocabularyReviewId: null },
      ])
      expect(completions[1]?.completedAt).toEqual(completions[0]?.completedAt)
    })

    it("単語のマスが現在地のときに問題が非公開にされて今日の分が 0 枚になったら、次の読解の提出で単語のマスを活動なしで埋め、提出で読解のマスを埋める", async () => {
      const { attempt, passage, token, user } = await setupAttempt()
      const emptyBody = { active_seconds: 60, answers: [], translated_block_count: 0, word_lookups: [] }
      await request(app).post(`/api/attempt/${attempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(emptyBody)
      await testDb.update(passages).set({ status: "draft" }).where(eq(passages.id, passage.id))
      const draft = await insertGeneratedPassage({ status: "draft" })
      const secondAttempt = await insertReadingAttempt(draft.passage.id, { startedAt: new Date(Date.now() - 60 * 1000), userId: user.id })

      const res = await request(app).post(`/api/attempt/${secondAttempt.id}/submit`).set("Authorization", `Bearer ${token}`).send(emptyBody)

      expect(res.status).toBe(200)
      /**
       * 単語帳の今日の分は 0 枚のままなので、提出で埋めた読解のマスの次の単語のマスも続けて埋まる
       */
      expect(res.body.rewards.path.completed_tiles.map((tile: { key: string }) => tile.key)).toEqual([
        "warmup.vocabulary-1",
        "warmup.reading-2",
        "warmup.vocabulary-2",
      ])
      expect(await selectPathCompletions(user.id)).toMatchObject([
        { readingAttemptId: attempt.id, tileKey: "warmup.reading-1" },
        { readingAttemptId: null, tileKey: "warmup.vocabulary-1", vocabularyReviewId: null },
        { readingAttemptId: secondAttempt.id, tileKey: "warmup.reading-2" },
        { readingAttemptId: null, tileKey: "warmup.vocabulary-2", vocabularyReviewId: null },
      ])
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
        path: { completed_tiles: [FIRST_TILE] },
        streak: { current: 2, is_first_of_day: true },
        xp: {
          breakdown: [
            { amount: 5, count: 1, kind: "reading_repeat_submission" },
            { amount: 2, count: 1, kind: "reading_correct_answers" },
          ],
          earned: 7,
        },
      })
    })

    it("同時に 2 回送っても両方 200 で同じ結果を返し、回答の行は 1 組・埋まったマスは 1 行だけ", async () => {
      const { attempt, glossary, questions, token, user } = await setupAttempt()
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
      expect(await selectPathCompletions(user.id)).toHaveLength(1)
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

    it("学習パスの記録に失敗したら 500 で、提出も巻き戻す（挑戦は挑戦中のまま、回答も残らない）", async () => {
      /**
       * マスの書き込みだけが落ちる Repository（DB の障害の代わり）
       */
      class FailingLearningPathRepository extends DrizzleLearningPathRepository {
        public override async insertCompletions(
          _inputs: InsertLearningPathCompletionInput[],
          _tx: TransactionContext,
        ): Promise<LearningPathCompletion[]> {
          throw new Error("Database connection failed")
        }
      }
      const failingApp = createTestApp()
      failingApp.use("/api/attempt", attemptRouter({ submit: buildSubmitController(new FailingLearningPathRepository(testDb)) }))
      attachUnhandledExceptionHandler(failingApp)
      const { attempt, glossary, questions, token, user } = await setupAttempt()

      const res = await request(failingApp)
        .post(`/api/attempt/${attempt.id}/submit`)
        .set("Authorization", `Bearer ${token}`)
        .send(buildRequestBody(questions.map((question) => question.id), glossary[0].id))

      expect(res.status).toBe(500)
      expect(await selectAttempt(attempt.id)).toMatchObject({ status: "in_progress", submittedAt: null })
      expect(await selectAnswers(attempt.id)).toEqual([])
      expect(await selectWordLookups(attempt.id)).toEqual([])
      expect(await selectPathCompletions(user.id)).toEqual([])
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
