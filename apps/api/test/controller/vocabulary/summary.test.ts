import request from "supertest"

import { userSubscriptions } from "@repo/db"
import { PLAN_LIMITS, VOCABULARY_DAILY_NEW_WORD_LIMIT } from "@repo/domain"

import { VocabularySummaryController } from "../../../src/controller/vocabulary/summary"
import { generateAccessToken } from "../../../src/lib/jwt"
import { DrizzleUserRepository } from "../../../src/repository/drizzle/user-repository"
import { DrizzleUserSubscriptionRepository } from "../../../src/repository/drizzle/user-subscription-repository"
import { DrizzleVocabularyRepository } from "../../../src/repository/drizzle/vocabulary-repository"
import { vocabularyRouter } from "../../../src/routes/vocabulary-router"
import {
  insertLookedUpWords,
  insertMasteredVocabularyCards,
  insertNewWordsStartedOn,
  insertReadPassage,
  insertReviewsOn,
  insertStarterVocabularyEntry,
  insertVocabularyCard,
  insertVocabularyCards,
} from "../../fixture/vocabulary"
import { attachUnhandledExceptionHandler, createTestApp, createTestUser } from "../helper"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../setup"

const app = createTestApp()

app.use(
  "/api/vocabulary",
  vocabularyRouter({
    summary: new VocabularySummaryController(
      {
        userRepository: new DrizzleUserRepository(testDb),
        userSubscriptionRepository: new DrizzleUserSubscriptionRepository(testDb),
        vocabularyRepository: new DrizzleVocabularyRepository(testDb),
      },
      { promoProUntil: null },
    ),
  }),
)
attachUnhandledExceptionHandler(app)

/**
 * Free で、カードが cardCount 枚・今日答えた復習が reviewedTodayCount 枚のときの usage
 */
const buildFreeUsage = (cardCount: number, reviewedTodayCount: number) => ({
  vocabulary_cards: { limit: PLAN_LIMITS.vocabularyCards, remaining: Math.max(0, PLAN_LIMITS.vocabularyCards - cardCount), used: cardCount },
  vocabulary_daily_reviews: {
    limit: PLAN_LIMITS.vocabularyDailyReviews,
    remaining: Math.max(0, PLAN_LIMITS.vocabularyDailyReviews - reviewedTodayCount),
    used: reviewedTodayCount,
  },
})

/**
 * 上限で何も止めていないときの blocking_limits
 */
const NO_BLOCKING_LIMITS = { vocabulary_cards: null, vocabulary_daily_reviews: null }

/**
 * テストのユーザーの timezone（Asia/Tokyo）では 2026-10-15、UTC では 2026-10-14
 */
const TOKYO_EARLY_MORNING = new Date("2026-10-14T15:30:00.000Z")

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

describe("GET /api/vocabulary/summary", () => {
  describe("正常系", () => {
    it("問題を解いていないユーザーはすべて 0 で、次の復習の日は null", async () => {
      const { token } = await createTestUser()

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toEqual({
        blocking_limits: NO_BLOCKING_LIMITS,
        due_count: 0,
        learning_count: 0,
        mastered_count: 0,
        new_count: 0,
        new_words_resume_tomorrow: false,
        next_due_date: null,
        today_new_count: 0,
        today_review_count: 0,
        usage: buildFreeUsage(0, 0),
      })
    })

    it("問題を解いていないユーザーにも、最初の束の語が新しい単語に数えられる", async () => {
      const { token } = await createTestUser()
      await insertStarterVocabularyEntry()
      await insertStarterVocabularyEntry({ lemma: "omit", position: 1, sentence: "You can omit the slash.", surface: "omit" })

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({ due_count: 0, learning_count: 0, mastered_count: 0, new_count: 2, next_due_date: null, today_new_count: 2 })
    })

    it("今日の復習・新しい単語・復習中・覚えた単語の数と次の復習の日を返す", async () => {
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertStarterVocabularyEntry()
      await insertVocabularyCard(user.id, { dueDate: "2026-01-01", lemma: "opt out of", stage: 1 })
      await insertVocabularyCard(user.id, { dueDate: "2999-12-31", lemma: "escape hatch", stage: 3 })
      await insertVocabularyCard(user.id, { dueDate: null, lemma: "ensure", stage: 4 })

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body).toEqual({
        blocking_limits: NO_BLOCKING_LIMITS,
        due_count: 1,
        learning_count: 2,
        mastered_count: 1,
        new_count: 1,
        new_words_resume_tomorrow: false,
        next_due_date: "2999-12-31",
        today_new_count: 1,
        today_review_count: 1,
        usage: buildFreeUsage(2, 0),
      })
    })

    it.each([
      ["今日（users.timezone）", "2026-10-15", 3],
      ["users.timezone で前の日（UTC では今日）", "2026-10-14", 15],
    ])("%s（%s）に上限の 3 語前まで新しい単語を始めていれば、今日出す新しい単語は %d 語で、まだ出ていない単語の数は切らない（日付の境目）", async (_label, studyDate, todayNewCount) => {
      /**
       * テストのユーザーの timezone（Asia/Tokyo）では 2026-10-15、UTC では 2026-10-14。Date だけを止める（タイマーは動かす）
       */
      vi.useFakeTimers({ now: TOKYO_EARLY_MORNING, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, 12)
      await insertNewWordsStartedOn(user.id, studyDate, VOCABULARY_DAILY_NEW_WORD_LIMIT - 3)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({ new_count: 15, today_new_count: todayNewCount })
    })

    it.each([
      ["今日（users.timezone）", "2026-10-15", 0, PLAN_LIMITS.vocabularyDailyReviews],
      ["users.timezone で前の日（UTC では今日）", "2026-10-14", 3, 0],
    ])("Free で%s（%s）に復習を上限まで答えていれば、今日出す復習は %d 枚で、今日の復習の数は切らない（日付の境目）", async (_label, studyDate, todayReviewCount, reviewedTodayCount) => {
      vi.useFakeTimers({ now: TOKYO_EARLY_MORNING, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      for (const lemma of ["stay in sync with", "escape hatch", "opt out of"]) await insertVocabularyCard(user.id, { dueDate: "2026-10-01", lemma })
      await insertReviewsOn(user.id, studyDate, PLAN_LIMITS.vocabularyDailyReviews)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        due_count: 3,
        today_review_count: todayReviewCount,
        usage: buildFreeUsage(3 + PLAN_LIMITS.vocabularyDailyReviews, reviewedTodayCount),
      })
    })

    it.each([
      ["上限の 1 枚手前なら止めない", PLAN_LIMITS.vocabularyDailyReviews - 1, null],
      ["上限ちょうどなら止める", PLAN_LIMITS.vocabularyDailyReviews, { limit: PLAN_LIMITS.vocabularyDailyReviews }],
    ])("Free で今日の復習が残り、今日答えた復習が%s（%d 枚。境界値）", async (_label, reviewedTodayCount, expected) => {
      vi.useFakeTimers({ now: TOKYO_EARLY_MORNING, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      for (const lemma of ["stay in sync with", "escape hatch", "opt out of"]) await insertVocabularyCard(user.id, { dueDate: "2026-10-01", lemma })
      await insertReviewsOn(user.id, "2026-10-15", reviewedTodayCount)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body.blocking_limits).toEqual({ vocabulary_cards: null, vocabulary_daily_reviews: expected })
    })

    it.each([
      ["上限の 1 枚手前", PLAN_LIMITS.vocabularyCards - 1, 1, null],
      ["上限ちょうど", PLAN_LIMITS.vocabularyCards, 0, { limit: PLAN_LIMITS.vocabularyCards }],
    ])("Free でカードが%s（%d 枚）なら、今日出す新しい単語は %d 語で、まだ出ていない単語の数は切らない。上限ちょうどならカードの数の上限で止める（境界値）", async (_label, cardCount, todayNewCount, blockingCardLimit) => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, 12)
      await insertVocabularyCards(user.id, cardCount)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        blocking_limits: { vocabulary_cards: blockingCardLimit },
        new_count: 15,
        today_new_count: todayNewCount,
        usage: buildFreeUsage(cardCount, 0),
      })
    })

    it.each([
      ["除くと上限の 1 枚手前", PLAN_LIMITS.vocabularyCards - 1, 1, null],
      ["除いても上限ちょうど", PLAN_LIMITS.vocabularyCards, 0, { limit: PLAN_LIMITS.vocabularyCards }],
    ])("Free で覚えた単語が 1 枚あり、覚えた単語を%s（%d 枚）なら、カードの使った数に覚えた単語を数えず、今日出す新しい単語は %d 語。上限ちょうどならカードの数の上限で止める（境界値）", async (_label, cardCount, todayNewCount, blockingCardLimit) => {
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, 12)
      await insertVocabularyCards(user.id, cardCount)
      await insertMasteredVocabularyCards(user.id, 1)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.status).toBe(200)
      expect(res.body).toMatchObject({
        blocking_limits: { vocabulary_cards: blockingCardLimit },
        today_new_count: todayNewCount,
        usage: buildFreeUsage(cardCount, 0),
      })
    })

    it("Free でカードが上限なら、まだ出ていない単語が 0 語でもカードの数の上限で止めていると返す（問題を解いて増えた単語もカードにできない）", async () => {
      const { token, user } = await createTestUser()
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({
        blocking_limits: { vocabulary_cards: { limit: PLAN_LIMITS.vocabularyCards }, vocabulary_daily_reviews: null },
        new_count: 0,
        new_words_resume_tomorrow: false,
      })
    })

    it("今日の新しい単語を 1 日の上限まで始め、まだ出ていない単語が残っていれば、新しい単語は明日また出る", async () => {
      vi.useFakeTimers({ now: TOKYO_EARLY_MORNING, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, 12)
      await insertNewWordsStartedOn(user.id, "2026-10-15", VOCABULARY_DAILY_NEW_WORD_LIMIT)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({ blocking_limits: NO_BLOCKING_LIMITS, new_count: 15, new_words_resume_tomorrow: true, today_new_count: 0 })
    })

    it("Pro は上限で切らず、上限を null にして使った数を返す", async () => {
      vi.useFakeTimers({ now: TOKYO_EARLY_MORNING, toFake: ["Date"] })
      const { token, user } = await createTestUser()
      await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: new Date("2026-10-01T00:00:00.000Z"), userId: user.id })
      const read = await insertReadPassage(user.id, "2026-10-10T03:00:00.000Z")
      await insertLookedUpWords(read.attempt, 12)
      await insertVocabularyCards(user.id, PLAN_LIMITS.vocabularyCards)
      await insertReviewsOn(user.id, "2026-10-15", PLAN_LIMITS.vocabularyDailyReviews)

      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${token}`)

      expect(res.body).toMatchObject({
        blocking_limits: NO_BLOCKING_LIMITS,
        today_new_count: 15,
        usage: {
          vocabulary_cards: { limit: null, remaining: null, used: PLAN_LIMITS.vocabularyCards + PLAN_LIMITS.vocabularyDailyReviews },
          vocabulary_daily_reviews: { limit: null, remaining: null, used: PLAN_LIMITS.vocabularyDailyReviews },
        },
      })
    })
  })

  describe("異常系", () => {
    it("トークンなしは 401", async () => {
      expect((await request(app).get("/api/vocabulary/summary")).status).toBe(401)
    })

    it("トークンのユーザーが存在しなければ 401", async () => {
      const res = await request(app).get("/api/vocabulary/summary").set("Authorization", `Bearer ${generateAccessToken(999999)}`)
      expect(res.status).toBe(401)
    })
  })
})
