import request from "supertest"

import { eq, learningPathCompletions, vocabularyCards, vocabularyReviews } from "@repo/db"
import { addDaysToDate } from "@repo/domain"

import { UserStatsController } from "../../../src/controller/user/stats"
import { VocabularyReviewController } from "../../../src/controller/vocabulary/review"
import { VocabularySessionController } from "../../../src/controller/vocabulary/session"
import { VocabularySummaryController } from "../../../src/controller/vocabulary/summary"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleLearningPathRepository } from "../../../src/repository/drizzle/learning-path-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageAudioRepository } from "../../../src/repository/drizzle/passage-audio-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { DrizzleWordAudioRepository } from "../../../src/repository/drizzle/word-audio-repository"
import { userRouter } from "../../../src/routes/user-router"
import { vocabularyRouter } from "../../../src/routes/vocabulary-router"
import { insertPathCompletion } from "../../fixture/learning-path"
import {
  insertDictionaryEntry,
  insertReadPassage,
  insertVocabularyCard,
  insertVocabularyReview,
  insertWordLookup,
} from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const userRepository = new DrizzleUserRepository(testDb)
const vocabularyRepository = new DrizzleVocabularyRepository(testDb)

const app = createTestApp()

app.use(
  "/api/vocabulary",
  vocabularyRouter({
    review: new VocabularyReviewController(
      new DrizzleLearningPathRepository(testDb),
      learningRecordRepository,
      new DrizzleTransactionRunner(testDb),
      userRepository,
      vocabularyRepository,
    ),
    /**
     * 発音の音声は使わない（AUDIO_PUBLIC_URL_BASE が無いのと同じ）
     */
    session: new VocabularySessionController(
      userRepository,
      vocabularyRepository,
      new DrizzlePassageAudioRepository(testDb),
      new DrizzleWordAudioRepository(testDb),
      null,
    ),
    summary: new VocabularySummaryController(userRepository, vocabularyRepository),
  }),
)
/**
 * 答えを 2 回送ったときに XP の累計が 1 回分だけ増えることを、累計を返す API で確かめる
 */
app.use(
  "/api/user",
  userRouter({ stats: new UserStatsController(learningRecordRepository, new DrizzleUserGoalRepository(testDb), userRepository) }),
)
attachUnhandledExceptionHandler(app)

/**
 * 今日の最初の学習で保存された 1 枚の答えの報酬（insertReadPassage の挑戦は今日より前の日）
 */
const FIRST_REVIEW_REWARDS = {
  path: { completed_tile: null },
  streak: { current: 1, is_first_of_day: true },
  xp: { breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 },
}

const formatToday = (timeZone: string): string => new Intl.DateTimeFormat("sv-SE", { timeZone }).format(new Date())

const VOCABULARY_TILE = { is_unit_completed: false, key: "warmup.vocabulary-1", title: "単語帳を 1 回", unit_title: "準備運動" }

/**
 * 読んだ問題（用語集の 3 語が新しい単語になる）と、1 時間前に埋めた準備運動の 1 マス目（現在地が単語のマス）を入れる。
 * extraLemmas の分だけ、意味のある調べた単語を新しい単語に足す
 */
const setupVocabularyTile = async (userId: number, extraLemmas: string[] = []) => {
  const read = await insertReadPassage(userId, "2026-10-10T03:00:00.000Z")
  for (const lemma of extraLemmas) {
    await insertDictionaryEntry(lemma, `${lemma} の意味`)
    await insertWordLookup(read.attempt, { lemma, source: "dictionary", surface: lemma })
  }
  const readingCompletedAt = new Date(Date.now() - 60 * 60 * 1000)
  await insertPathCompletion(userId, {
    completedAt: readingCompletedAt,
    readingAttemptId: read.attempt.id,
    tileKey: "warmup.reading-1",
    tileKind: "reading",
  })
  return { read, readingCompletedAt }
}

const selectPathCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

const GLOSSARY_LEMMAS = ["stay in sync with", "escape hatch", "opt out of"]

const DICTIONARY_LEMMAS = ["alpha", "bravo", "charlie", "delta", "echo", "foxtrot", "golf", "hotel", "india"]

const buildBody = (overrides: Record<string, unknown> = {}) => ({
  active_seconds: 8,
  client_review_id: crypto.randomUUID(),
  grade: "remembered",
  lemma: "opt out of",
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

describe("POST /api/vocabulary/review", () => {
  describe("正常系", () => {
    it("新しい単語に覚えたで 200 と段階 1・3 日後を返し、カードと答えが 1 行ずつできる", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody())

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ due_date: addDaysToDate(today, 3), lemma: "opt out of", rewards: FIRST_REVIEW_REWARDS, stage: 1 })
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ lemma: "opt out of", stage: 1, userId: user.id }])
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ activeSeconds: 8, stageBefore: null, studyDate: today, userId: user.id }])
    })

    it("今日の分の段階 2 のカードにまだを付けると段階 0・翌日になり、答えが 1 行増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertVocabularyCard(user.id, { dueDate: today, lemma: "opt out of", stage: 2 })

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody({ grade: "forgot" }))

      expect(res.body).toEqual({ due_date: addDaysToDate(today, 1), lemma: "opt out of", rewards: FIRST_REVIEW_REWARDS, stage: 0 })
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ stageAfter: 0, stageBefore: 2 }])
    })

    it("答えたカード（次に出す日が今日より後）に別の client_review_id でもう一度答えても、段階は変わらず答えは 1 行で、XP は付かない（戻るボタンで古い 1 回分を答え直したとき）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const first = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody())

      const second = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody({ grade: "forgot" }))
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body).toEqual({
        ...first.body,
        rewards: { path: { completed_tile: null }, streak: { current: 1, is_first_of_day: false }, xp: { breakdown: [], earned: 0 } },
      })
      expect(stats.body.xp).toMatchObject({ total: 25 + 1 })
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ stage: 1 }])
      expect(await testDb.$count(vocabularyReviews)).toBe(1)
    })

    it("冪等: 同じ client_review_id で 2 回送ると 2 回目も同じ状態と報酬が返り、段階は 1 つしか進まず答えは 1 行で、XP の累計は 1 回分だけ増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const body = buildBody()
      const before = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      const first = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body)
      const afterFirst = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)
      const second = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body)
      const afterSecond = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body).toEqual(first.body)
      expect(second.body.rewards).toEqual(FIRST_REVIEW_REWARDS)
      expect(afterFirst.body.xp.total).toBe(before.body.xp.total + 1)
      expect(afterSecond.body.xp).toEqual(afterFirst.body.xp)
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ stage: 1 }])
      expect(await testDb.$count(vocabularyReviews)).toBe(1)
    })

    it("同じ client_review_id の 2 つのリクエストを同時に送っても、答えは 1 行・段階は 1 つだけ進む", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const body = buildBody()

      const responses = await Promise.all([
        request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body),
        request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body),
      ])

      expect(responses.map((res) => res.status)).toEqual([200, 200])
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ stage: 1 }])
      expect(await testDb.$count(vocabularyReviews)).toBe(1)
    })

    it("同じ日の 2 枚目の答えはその日の最初ではない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertVocabularyCard(user.id, { dueDate: today, lemma: "escape hatch", stage: 1 })
      await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody())

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody({ lemma: "escape hatch" }))

      expect(res.status).toBe(200)
      expect(res.body.rewards).toEqual({ ...FIRST_REVIEW_REWARDS, streak: { current: 1, is_first_of_day: false } })
    })

    it("現在地が単語のマスで 10 枚答えると、10 枚目のレスポンスにだけ埋まったマスが出て、11 枚目では出ない", async () => {
      const { token, user } = await createTestUser()
      await setupVocabularyTile(user.id, DICTIONARY_LEMMAS)
      const bodies = [...GLOSSARY_LEMMAS, ...DICTIONARY_LEMMAS].slice(0, 11).map((lemma) => buildBody({ lemma }))

      const responses = []
      for (const body of bodies) {
        responses.push(await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body))
      }

      expect(responses.map((res) => res.status)).toEqual(Array(11).fill(200))
      expect(responses.map((res) => res.body.rewards.path.completed_tile)).toEqual([...Array(9).fill(null), VOCABULARY_TILE, null])
      const [tenthReview] = await testDb
        .select({ id: vocabularyReviews.id })
        .from(vocabularyReviews)
        .where(eq(vocabularyReviews.clientReviewId, bodies[9]?.client_review_id ?? ""))
      expect(await selectPathCompletions(user.id)).toMatchObject([
        { tileKey: "warmup.reading-1" },
        { readingAttemptId: null, tileKey: "warmup.vocabulary-1", tileKind: "vocabulary", vocabularyReviewId: tenthReview?.id },
      ])
    })

    it("10 枚に届かなくても、今日の分（新しい単語 3 語）を全部答えた答えで単語のマスを埋める。その答えを再送しても 2 つ目のマスは埋まらない", async () => {
      const { token, user } = await createTestUser()
      await setupVocabularyTile(user.id)
      const bodies = GLOSSARY_LEMMAS.map((lemma) => buildBody({ lemma }))

      const responses = []
      for (const body of bodies) {
        responses.push(await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body))
      }
      const resent = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(bodies[2])

      expect(responses.map((res) => res.body.rewards.path.completed_tile)).toEqual([null, null, VOCABULARY_TILE])
      expect(resent.status).toBe(200)
      expect(resent.body).toEqual(responses[2]?.body)
      expect((await selectPathCompletions(user.id)).map((row) => row.tileKey)).toEqual(["warmup.reading-1", "warmup.vocabulary-1"])
    })

    it("単語のマスが現在地になる前に答えた分は数えない（過去の答えでマスを埋めない）", async () => {
      const { token, user } = await createTestUser()
      const { readingCompletedAt } = await setupVocabularyTile(user.id, DICTIONARY_LEMMAS)
      const today = formatToday(user.timezone)
      for (const lemma of ["kilo", "lima", "mike", "november", "oscar", "papa", "quebec", "romeo", "sierra", "tango"]) {
        const card = await insertVocabularyCard(user.id, { dueDate: addDaysToDate(today, 3), lemma })
        await insertVocabularyReview(user.id, card.id, { createdAt: new Date(readingCompletedAt.getTime() - 1000), studyDate: today })
      }

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody())

      expect(res.status).toBe(200)
      expect(res.body.rewards.path).toEqual({ completed_tile: null })
      expect((await selectPathCompletions(user.id)).map((row) => row.tileKey)).toEqual(["warmup.reading-1"])
    })

    it("見ていた秒数 999 は 200 で、60 秒で保存する", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody({ active_seconds: 999 }))

      expect(res.status).toBe(200)
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ activeSeconds: 60 }])
    })

    it("答えた後は 1 回分にそのカードが出ず、トップの新しい単語が 1 減って復習中が 1 増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const before = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody())

      const session = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)
      const after = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)
      expect(session.body.cards.map((card: { lemma: string }) => card.lemma)).not.toContain("opt out of")
      expect(after.body.new_count).toBe(before.body.new_count - 1)
      expect(after.body.learning_count).toBe(before.body.learning_count + 1)
    })
  })

  describe("異常系", () => {
    it("トークンなし・無効なトークンは 401", async () => {
      expect((await request(app).post("/api/vocabulary/review").send(buildBody())).status).toBe(401)
      expect((await request(app).post("/api/vocabulary/review").set("Authorization", "Bearer invalid").send(buildBody())).status).toBe(401)
    })

    it("トークンのユーザーが存在しなければ 401 で、行は作られない", async () => {
      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${generateAccessToken(999999)}`).send(buildBody())

      expect(res.status).toBe(401)
      expect(await testDb.$count(vocabularyCards)).toBe(0)
    })

    it("候補に無い見出し語は 404 で、行は作られない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody({ lemma: "unknown" }))

      expect(res.status).toBe(404)
      expect(await testDb.$count(vocabularyCards)).toBe(0)
    })

    it.each([
      ["client_review_id が UUID でない", { client_review_id: "abc" }],
      ["client_review_id の欠落", { client_review_id: undefined }],
      ["grade が skip", { grade: "skip" }],
      ["lemma が空文字", { lemma: "" }],
      ["lemma が空白だけ", { lemma: "   " }],
      ["lemma が 201 文字", { lemma: "a".repeat(201) }],
      ["active_seconds が -1", { active_seconds: -1 }],
      ["active_seconds が 1.5", { active_seconds: 1.5 }],
      ["active_seconds の欠落", { active_seconds: undefined }],
    ])("%s は 400 で、行は作られない", async (_, overrides) => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildBody(overrides))

      expect(res.status).toBe(400)
      expect(await testDb.$count(vocabularyCards)).toBe(0)
    })
  })
})
