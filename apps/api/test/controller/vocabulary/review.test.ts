import request from "supertest"

import { reviewVocabularyCardLimitErrorDetailSchema } from "@repo/api-schema"
import { eq, learningPathCompletions, streakRescues, userSubscriptions, vocabularyCards, vocabularyReviews } from "@repo/db"
import { addDaysToDate, getWeekRange, PLAN_LIMITS } from "@repo/domain"

import { UserStatsController } from "../../../src/controller/user/stats"
import { VocabularyReviewController } from "../../../src/controller/vocabulary/review"
import { VocabularySessionController } from "../../../src/controller/vocabulary/session"
import { VocabularySummaryController } from "../../../src/controller/vocabulary/summary"
import { generateAccessToken } from "../../../src/lib/jwt"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { DrizzleGrammarProgressRepository } from "../../../src/repository/drizzle/grammar-progress-repository"
import { DrizzleLearningRecordRepository } from "../../../src/repository/drizzle/learning-record-repository"
import { DrizzlePassageAudioRepository } from "../../../src/repository/drizzle/passage-audio-repository"
import { DrizzleStreakRescueRepository } from "../../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../../src/repository/drizzle/transaction-runner"
import { DrizzleUserGoalRepository } from "../../../src/repository/drizzle/user-goal-repository"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { DrizzleWeeklyMissionRepository } from "../../../src/repository/drizzle/weekly-mission-repository"
import { DrizzleWordAudioRepository } from "../../../src/repository/drizzle/word-audio-repository"
import { userRouter } from "../../../src/routes/user-router"
import { vocabularyRouter } from "../../../src/routes/vocabulary-router"
import { FakeEventTracker } from "../../fixture/fake-event-tracker"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { insertGrammarAnswer } from "../../fixture/grammar-progress"
import { insertUserGoal } from "../../fixture/learning-record"
import { insertMasteredVocabularyCards, insertReadPassage, insertReviewsOn, insertStarterVocabularyEntry, insertVocabularyCard, insertVocabularyCards } from "../../fixture/vocabulary"
import { insertWeeklyMission, selectWeeklyMissions } from "../../fixture/weekly-mission"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser, formatToday } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const grammarContentRepository = new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false })
const grammarProgressRepository = new DrizzleGrammarProgressRepository(testDb)
const learningRecordRepository = new DrizzleLearningRecordRepository(testDb)
const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
const userGoalRepository = new DrizzleUserGoalRepository(testDb)
const userRepository = new DrizzleUserRepository(testDb)
const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)
const vocabularyRepository = new DrizzleVocabularyRepository(testDb)
const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(testDb)
const eventTracker = new FakeEventTracker()

const app = createTestApp()

app.use(
  "/api/vocabulary",
  vocabularyRouter({
    review: new VocabularyReviewController(
      {
        grammarContentRepository,
        grammarProgressRepository,
        learningRecordRepository,
        streakRescueRepository,
        transactionRunner: new DrizzleTransactionRunner(testDb),
        userGoalRepository,
        userRepository,
        userSubscriptionRepository,
        vocabularyRepository,
        weeklyMissionRepository,
      },
      { eventTracker, promoProUntil: null },
    ),
    /**
     * 発音の音声は使わない（AUDIO_PUBLIC_URL_BASE が無いのと同じ）
     */
    session: new VocabularySessionController(
      {
        passageAudioRepository: new DrizzlePassageAudioRepository(testDb),
        userRepository,
        userSubscriptionRepository,
        vocabularyRepository,
        wordAudioRepository: new DrizzleWordAudioRepository(testDb),
      },
      { audioPublicUrlBase: null, promoProUntil: null },
    ),
    summary: new VocabularySummaryController({ userRepository, userSubscriptionRepository, vocabularyRepository }, { promoProUntil: null }),
  }),
)
/**
 * 答えを 2 回送ったときに XP の累計が 1 回分だけ増えることを、累計を返す API で確かめる
 */
app.use(
  "/api/user",
  userRouter({ stats: new UserStatsController(
    {
      grammarContentRepository,
      grammarProgressRepository,
      learningRecordRepository,
      streakRescueRepository,
      userGoalRepository,
      userRepository,
      userSubscriptionRepository,
      weeklyMissionRepository,
    },
    { promoProUntil: null },
  ) }),
)
attachUnhandledExceptionHandler(app)

/**
 * 今日の最初の学習で保存された 1 枚の答えの報酬（insertReadPassage の挑戦は今日より前の日）
 */
const FIRST_REVIEW_REWARDS = {
  level_up: null,
  path: { completed_tiles: [] },
  streak: { current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] },
  weekly_mission: null,
  xp: { breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 },
}

/**
 * ユーザーの学習パスの埋めたマスの行（`learning_path_completions` テーブル）を id の順に読む
 */
const selectPathCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

const GLOSSARY_LEMMAS = ["stay in sync with", "escape hatch", "opt out of"]

/**
 * opt out of を覚えていた（remembered）単語の復習のリクエストのボディを作る。client_review_id は毎回変え、overrides で項目を上書きする
 */
const buildReviewRequestBody = (overrides: Record<string, unknown> = {}) => ({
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

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(res.body).toEqual({ due_date: addDaysToDate(today, 3), lemma: "opt out of", rewards: FIRST_REVIEW_REWARDS, stage: 1 })
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ lemma: "opt out of", stage: 1, userId: user.id }])
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ activeSeconds: 8, stageBefore: null, studyDate: today, userId: user.id }])
    })

    it("問題を解いていないユーザーが最初の束の語に答えると、200 でカードができる", async () => {
      const { token, user } = await createTestUser()
      await insertStarterVocabularyEntry()
      const today = formatToday(user.timezone)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "ensure" }))

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ due_date: addDaysToDate(today, 3), lemma: "ensure", stage: 1 })
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ lemma: "ensure", stage: 1, userId: user.id }])
    })

    it("今日の分の段階 2 のカードにまだを付けると段階 0・翌日になり、答えが 1 行増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertVocabularyCard(user.id, { dueDate: today, lemma: "opt out of", stage: 2 })

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ grade: "forgot" }))

      expect(res.body).toEqual({ due_date: addDaysToDate(today, 1), lemma: "opt out of", rewards: FIRST_REVIEW_REWARDS, stage: 0 })
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ stageAfter: 0, stageBefore: 2 }])
    })

    it("答えたカード（次に出す日が今日より後）に別の client_review_id でもう一度答えても、段階は変わらず答えは 1 行で、XP は付かない（戻るボタンで古い 1 回分を答え直したとき）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const first = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      const second = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ grade: "forgot" }))
      const stats = await request(app).get("/api/user/stats").set("Authorization", `Bearer ${token}`)

      expect(second.status).toBe(200)
      expect(second.body).toEqual({
        ...first.body,
        rewards: {
          level_up: null,
          path: { completed_tiles: [] },
          streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
          weekly_mission: null,
          xp: { breakdown: [], earned: 0 },
        },
      })
      expect(stats.body.xp).toMatchObject({ total: 25 + 1 })
      expect(await testDb.select().from(vocabularyCards)).toMatchObject([{ stage: 1 }])
      expect(await testDb.$count(vocabularyReviews)).toBe(1)
    })

    it("冪等: 同じ client_review_id で 2 回送ると 2 回目も同じ状態と報酬が返り、段階は 1 つしか進まず答えは 1 行で、XP の累計は 1 回分だけ増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const body = buildReviewRequestBody()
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
      const body = buildReviewRequestBody()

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
      await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "escape hatch" }))

      expect(res.status).toBe(200)
      expect(res.body.rewards).toEqual({ ...FIRST_REVIEW_REWARDS, streak: { current: 1, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] } })
    })

    it("単語帳の答えでは learning_path_completions に行が増えず、rewards.path.completed_tiles は空の配列（今日の分を全部答えても）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const responses = []
      for (const lemma of GLOSSARY_LEMMAS) {
        responses.push(await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma })))
      }

      expect(responses.map((res) => res.status)).toEqual([200, 200, 200])
      expect(responses.map((res) => res.body.rewards.path)).toEqual(Array(3).fill({ completed_tiles: [] }))
      expect(await selectPathCompletions(user.id)).toEqual([])
    })

    it("見ていた秒数 999 は 200 で、60 秒で保存する", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ active_seconds: 999 }))

      expect(res.status).toBe(200)
      expect(await testDb.select().from(vocabularyReviews)).toMatchObject([{ activeSeconds: 60 }])
    })

    it("答えた後は 1 回分にそのカードが出ず、トップの新しい単語が 1 減って復習中が 1 増える", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const before = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      const session = await request(app).get("/api/vocabulary/session").set("Authorization", `Bearer ${token}`)
      const after = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)
      expect(session.body.cards.map((card: { lemma: string }) => card.lemma)).not.toContain("opt out of")
      expect(after.body.new_count).toBe(before.body.new_count - 1)
      expect(after.body.learning_count).toBe(before.body.learning_count + 1)
    })
  })

  describe("異常系", () => {
    it("トークンなし・無効なトークンは 401", async () => {
      expect((await request(app).post("/api/vocabulary/review").send(buildReviewRequestBody())).status).toBe(401)
      expect((await request(app).post("/api/vocabulary/review").set("Authorization", "Bearer invalid").send(buildReviewRequestBody())).status).toBe(401)
    })

    it("トークンのユーザーが存在しなければ 401 で、行は作られない", async () => {
      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${generateAccessToken(999999)}`).send(buildReviewRequestBody())

      expect(res.status).toBe(401)
      expect(await testDb.$count(vocabularyCards)).toBe(0)
    })

    it("候補に無い見出し語は 404 で、行は作られない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "unknown" }))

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

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody(overrides))

      expect(res.status).toBe(400)
      expect(await testDb.$count(vocabularyCards)).toBe(0)
    })
  })
})

describe("POST /api/vocabulary/review（Free の単語帳の上限）", () => {
  /**
   * テストのユーザーの timezone（Asia/Tokyo）では 2026-10-15 00:30、UTC では 2026-10-14
   */
  const NOW = new Date("2026-10-14T15:30:00.000Z")

  /**
   * 読んだ本文の用語集（opt out of など）が出題の候補にあり、今日の日付を NOW に止めたユーザーを作る
   */
  const setupReader = async () => {
    vi.useFakeTimers({ now: NOW, toFake: ["Date"] })
    const { token, user } = await createTestUser()
    await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
    return { token, user }
  }

  beforeEach(() => {
    eventTracker.inputs.length = 0
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe("正常系", () => {
    it("カードが上限の 1 枚手前なら、新しい単語に答えて 200 でカードができる（境界値）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards - 1)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(await testDb.$count(vocabularyCards)).toBe(PLAN_LIMITS.vocabularyCards)
    })

    it("覚えた単語を含めるとカードが上限ちょうどでも、除くと 1 枚手前なら、新しい単語に答えて 200 でカードができる（覚えた単語は数えない。境界値）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards - 1)
      await insertMasteredVocabularyCards(user.id, 1)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(await testDb.$count(vocabularyCards)).toBe(PLAN_LIMITS.vocabularyCards + 1)
      expect(eventTracker.inputs.filter((input) => input.name === "plan_limit_reached")).toEqual([])
    })

    it("users.timezone で前の日（UTC では今日）に復習を上限まで答えていても、今日の復習に答えて 200（日付の境目）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCard(user.id, { dueDate: "2026-10-15", lemma: "opt out of", stage: 1 })
      await insertReviewsOn(user.id, "2026-10-14", PLAN_LIMITS.vocabularyDailyReviews)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ lemma: "opt out of", stage: 2 })
    })

    it("今日の復習が上限でも、新しい単語に初めて答えるのは 200（新しい単語は 1 日の新しい単語の上限で数える）", async () => {
      const { token, user } = await setupReader()
      await insertReviewsOn(user.id, "2026-10-15", PLAN_LIMITS.vocabularyDailyReviews)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ lemma: "opt out of", stage: 1 })
    })

    it("Pro はカードも今日の復習も上限を超えて答えられる", async () => {
      const { token, user } = await setupReader()
      await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-10-01T00:00:00.000Z"), userId: user.id })
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards)
      await insertReviewsOn(user.id, "2026-10-15", PLAN_LIMITS.vocabularyDailyReviews)
      await insertVocabularyCard(user.id, { dueDate: "2026-10-15", lemma: "escape hatch", stage: 1 })

      const newWord = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())
      const review = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "escape hatch" }))

      expect([newWord.status, review.status]).toEqual([200, 200])
      expect(eventTracker.inputs).toEqual([])
    })
  })

  describe("異常系", () => {
    it("カードが上限ちょうどなら、新しい単語の答えは 403（vocabulary_card_limit）で、カードも答えも作らずに plan_limit_reached を送る（境界値）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(403)
      expect(res.body).toEqual({
        details: [{ code: "vocabulary_card_limit", message: expect.any(String), meta: { limit: PLAN_LIMITS.vocabularyCards }, path: [] }],
        error: expect.any(String),
        status_code: 403,
      })
      expect(reviewVocabularyCardLimitErrorDetailSchema.safeParse(res.body.details[0]).success).toBe(true)
      expect(await testDb.$count(vocabularyCards)).toBe(PLAN_LIMITS.vocabularyCards)
      expect(await testDb.$count(vocabularyReviews)).toBe(0)
      expect(eventTracker.inputs).toEqual([
        {
          name: "plan_limit_reached",
          properties: { limit: "vocabulary_card_limit", max: PLAN_LIMITS.vocabularyCards, used: PLAN_LIMITS.vocabularyCards },
          source: "api",
          userId: user.id,
        },
      ])
    })

    it("覚えた単語を除いてもカードが上限ちょうどなら、覚えた単語があっても新しい単語の答えは 403 で、使った数に覚えた単語を数えない（境界値）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards)
      await insertMasteredVocabularyCards(user.id, 1)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(403)
      expect(res.body.details).toEqual([{ code: "vocabulary_card_limit", message: expect.any(String), meta: { limit: PLAN_LIMITS.vocabularyCards }, path: [] }])
      expect(await testDb.$count(vocabularyCards)).toBe(PLAN_LIMITS.vocabularyCards + 1)
      expect(eventTracker.inputs).toEqual([
        {
          name: "plan_limit_reached",
          properties: { limit: "vocabulary_card_limit", max: PLAN_LIMITS.vocabularyCards, used: PLAN_LIMITS.vocabularyCards },
          source: "api",
          userId: user.id,
        },
      ])
    })

    it("今日の復習が上限ちょうどなら、今日の復習の答えは 403（vocabulary_daily_review_limit）で数え直す時刻（東京の次の日の 0 時）を返し、カードを進めない（境界値）", async () => {
      const { token, user } = await setupReader()
      await insertVocabularyCard(user.id, { dueDate: "2026-10-15", lemma: "opt out of", stage: 1 })
      await insertReviewsOn(user.id, "2026-10-15", PLAN_LIMITS.vocabularyDailyReviews)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(403)
      expect(res.body.details).toEqual([
        {
          code: "vocabulary_daily_review_limit",
          message: expect.any(String),
          meta: { limit: PLAN_LIMITS.vocabularyDailyReviews, resets_at: "2026-10-15T15:00:00.000Z" },
          path: [],
        },
      ])
      expect(reviewVocabularyCardLimitErrorDetailSchema.safeParse(res.body.details[0]).success).toBe(true)
      expect(await testDb.select().from(vocabularyCards).where(eq(vocabularyCards.lemma, "opt out of"))).toMatchObject([{ dueDate: "2026-10-15", stage: 1 }])
      expect(await testDb.$count(vocabularyReviews)).toBe(PLAN_LIMITS.vocabularyDailyReviews)
      expect(eventTracker.inputs).toMatchObject([{ name: "plan_limit_reached", properties: { limit: "vocabulary_daily_review_limit" } }])
    })
  })
})

describe("POST /api/vocabulary/review（連続日数の救済）", () => {
  /**
   * ユーザーの連続学習の救済の行（`streak_rescues` テーブル）を id の順に読む
   */
  const selectRescues = async (userId: number) =>
    testDb.select().from(streakRescues).where(eq(streakRescues.userId, userId)).orderBy(streakRescues.id)

  /**
   * 今日から daysAgo 日前の各日に文法の答えを 1 つずつ入れる
   */
  const insertStudyDays = async (userId: number, today: string, daysAgo: number[]) => {
    for (const days of daysAgo) await insertGrammarAnswer(userId, { studyDate: addDaysToDate(today, -days) })
  }

  describe("正常系", () => {
    it("昨日を休み救済が 1 つあれば、今日の最初の答えで昨日に救済を使い、報酬にお休みにした日を返す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertStudyDays(user.id, today, [3, 2])
      await testDb.insert(streakRescues).values({ earnedOn: addDaysToDate(today, -10), userId: user.id })

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(res.body.rewards.streak).toEqual({
        current: 3,
        earned_rescue: false,
        is_first_of_day: true,
        milestone: null,
        rescued_dates: [addDaysToDate(today, -1)],
      })
      expect(await selectRescues(user.id)).toMatchObject([{ usedOn: addDaysToDate(today, -1) }])
    })

    it("今日で連続 7 日になれば救済が 1 つ増え、節目の 7 を返す。同じ日の 2 枚目では増えず、知らせない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertStudyDays(user.id, today, [6, 5, 4, 3, 2, 1])

      const first = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())
      const second = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "escape hatch" }))

      expect(first.body.rewards.streak).toEqual({ current: 7, earned_rescue: true, is_first_of_day: true, milestone: 7, rescued_dates: [] })
      expect(second.body.rewards.streak).toEqual({ current: 7, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] })
      expect(await selectRescues(user.id)).toMatchObject([{ earnedOn: today, usedOn: null }])
    })
  })

  describe("異常系", () => {
    it("2 日休み・救済が 1 つなら使わず、連続は 1 から数え直す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertStudyDays(user.id, today, [4, 3])
      await testDb.insert(streakRescues).values({ earnedOn: addDaysToDate(today, -10), userId: user.id })

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.body.rewards.streak).toEqual({ current: 1, earned_rescue: false, is_first_of_day: true, milestone: null, rescued_dates: [] })
      expect(await selectRescues(user.id)).toMatchObject([{ usedOn: null }])
    })

    it("救済を 2 つ持っていれば、連続 7 日でも増えない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      const today = formatToday(user.timezone)
      await insertStudyDays(user.id, today, [6, 5, 4, 3, 2, 1])
      await testDb.insert(streakRescues).values([
        { earnedOn: addDaysToDate(today, -20), userId: user.id },
        { earnedOn: addDaysToDate(today, -13), userId: user.id },
      ])

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.body.rewards.streak).toEqual({ current: 7, earned_rescue: false, is_first_of_day: true, milestone: 7, rescued_dates: [] })
      expect(await selectRescues(user.id)).toHaveLength(2)
    })
  })
})

describe("POST /api/vocabulary/review（週のミッション）", () => {
  describe("正常系", () => {
    it("予定のあるユーザーの今週の最初の答えで、週のミッションの行を作る（先週の提出は数えず未達成のまま）", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertUserGoal(user.id)

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedAt: null,
        grammarTarget: 2,
        readingTarget: 2,
        vocabularyTarget: 20,
        weekStart: getWeekRange(formatToday(user.timezone)).start,
      }])
    })

    it("課題の残りが単語 1 枚なら、その答えで達成を書き、`weekly_mission` の救済を 1 つ増やす。報酬の weekly_mission は達成させた答え（の再送）だけに出し、2 枚目では何も変えない", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertReadPassage(user.id, `${today}T03:00:00.000Z`)
      await insertUserGoal(user.id)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 0, reading: 1, vocabulary: 1 })
      const body = buildReviewRequestBody()

      const first = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body)
      const second = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody({ lemma: "escape hatch" }))
      const resent = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(body)

      expect(first.status).toBe(200)
      expect(second.status).toBe(200)
      expect(first.body.rewards.streak.earned_rescue).toBe(false)
      expect(first.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      expect(second.body.rewards.weekly_mission).toBeNull()
      expect(resent.body.rewards.weekly_mission).toEqual({ rescue_earned: true })
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{
        completedActivityKey: `vocabulary_review:${body.client_review_id}`,
        completedAt: expect.any(Date),
        rescueEarned: true,
      }])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id)))
        .toMatchObject([{ earnedOn: today, reason: "weekly_mission", usedOn: null }])
    })
  })

  describe("異常系", () => {
    it("救済を 2 つ持っていれば、達成を書いても救済は増やさない（rescue_earned は false）", async () => {
      const { token, user } = await createTestUser()
      const today = formatToday(user.timezone)
      await insertReadPassage(user.id, `${today}T03:00:00.000Z`)
      await insertUserGoal(user.id)
      await insertWeeklyMission(user.id, getWeekRange(today).start, { grammar: 0, reading: 1, vocabulary: 1 })
      await testDb.insert(streakRescues).values([
        { earnedOn: addDaysToDate(today, -20), userId: user.id },
        { earnedOn: addDaysToDate(today, -13), userId: user.id },
      ])

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(res.body.rewards.weekly_mission).toEqual({ rescue_earned: false })
      expect(await selectWeeklyMissions(user.id)).toMatchObject([{ completedAt: expect.any(Date), rescueEarned: false }])
      expect(await testDb.select().from(streakRescues).where(eq(streakRescues.userId, user.id))).toHaveLength(2)
    })

    it("予定の無いユーザーの答えでは、週のミッションの行を作らない", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")

      const res = await request(app).post("/api/vocabulary/review").set("Authorization", `Bearer ${token}`).send(buildReviewRequestBody())

      expect(res.status).toBe(200)
      expect(await selectWeeklyMissions(user.id)).toEqual([])
    })
  })
})
