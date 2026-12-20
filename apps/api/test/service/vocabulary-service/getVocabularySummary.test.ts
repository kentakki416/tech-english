import { PLAN_LIMITS, VOCABULARY_DAILY_NEW_WORD_LIMIT } from "@repo/domain"

import { getVocabularySummary } from "../../../src/service/vocabulary-service"
import { buildUserSubscription } from "../plan-service/fixtures"

import { createMockUserRepository, createMockUserSubscriptionRepository, createMockVocabularyRepository, FIXED_NOW, USER } from "./fixtures"

const DEPS = { now: FIXED_NOW, promoProUntil: null }

/**
 * getVocabularySummary に渡す repo の mock を作る。既定は Free（購読の行が無い）
 */
const setup = () => {
  const userRepository = createMockUserRepository()
  const userSubscriptionRepository = createMockUserSubscriptionRepository()
  const vocabularyRepository = createMockVocabularyRepository()
  return { repo: { userRepository, userSubscriptionRepository, vocabularyRepository }, userRepository, userSubscriptionRepository, vocabularyRepository }
}

/**
 * 今日の復習とまだ出ていない単語が、Free の上限より多い
 */
const COUNTS_OVER_FREE_LIMITS = { dueCount: 50, learningCount: 120, masteredCount: 60, newCount: 300, newStartedTodayCount: 0, nextDueDate: null }

describe("getVocabularySummary", () => {
  describe("正常系", () => {
    it("users.timezone の今日で数を集め、今日出す復習と新しい単語の数と、Free の上限と使った数と残り、上限で止めているものを足して返す", async () => {
      const { repo, vocabularyRepository } = setup()
      const counts = { dueCount: 4, learningCount: 23, masteredCount: 41, newCount: 6, newStartedTodayCount: 2, nextDueDate: "2026-10-16" }
      vocabularyRepository.summarize.mockResolvedValue(counts)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 64, reviewedTodayCount: 3 })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toEqual({
        ok: true,
        value: {
          ...counts,
          blockingLimits: { vocabularyCards: null, vocabularyDailyReviews: null },
          newWordsResumeTomorrow: false,
          todayNewCount: 6,
          todayReviewCount: 4,
          usage: {
            vocabularyCards: { limit: PLAN_LIMITS.vocabularyCards, remaining: PLAN_LIMITS.vocabularyCards - 64, used: 64 },
            vocabularyDailyReviews: { limit: PLAN_LIMITS.vocabularyDailyReviews, remaining: PLAN_LIMITS.vocabularyDailyReviews - 3, used: 3 },
          },
        },
      })
      expect(vocabularyRepository.summarize).toHaveBeenCalledWith(USER.id, "2026-10-15")
      expect(vocabularyRepository.countCardsAndTodayReviews).toHaveBeenCalledWith(USER.id, "2026-10-15")
    })

    it.each([
      ["上限まであと 3 語", VOCABULARY_DAILY_NEW_WORD_LIMIT - 3, 3],
      ["上限に達した", VOCABULARY_DAILY_NEW_WORD_LIMIT, 0],
    ])("まだ出ていない単語が上限より多く、%s なら、今日出す新しい単語は上限の残り（%d 語始めて %d 語）。まだ出ていない単語の数は切らない", async (_label, newStartedTodayCount, todayNewCount) => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ dueCount: 0, learningCount: 0, masteredCount: 0, newCount: 300, newStartedTodayCount, nextDueDate: null })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { newCount: 300, todayNewCount } })
    })

    it("Free で今日の復習を上限の 2 枚手前まで答えていれば、今日出す復習は 2 枚。今日の復習の数は切らない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue(COUNTS_OVER_FREE_LIMITS)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 180, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews - 2 })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { dueCount: 50, todayReviewCount: 2 } })
    })

    it("Free でカードが上限の 5 枚手前なら、今日出す新しい単語は 1 日の新しい単語の上限より少ない 5 語（両方の上限が効く）", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue(COUNTS_OVER_FREE_LIMITS)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards - 5, reviewedTodayCount: 0 })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { newCount: 300, todayNewCount: 5 } })
    })

    it("Free で今日の復習を上限まで答え、今日の復習が残っていれば、1 日の復習の上限で止めていると返す", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue(COUNTS_OVER_FREE_LIMITS)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 180, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({
        ok: true,
        value: {
          blockingLimits: { vocabularyCards: null, vocabularyDailyReviews: { limit: PLAN_LIMITS.vocabularyDailyReviews } },
          todayReviewCount: 0,
          usage: { vocabularyDailyReviews: { remaining: 0 } },
        },
      })
    })

    it("Free でカードが上限なら、まだ出ていない単語が 0 語でもカードの数の上限で止めていると返し、新しい単語は明日また出ない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_OVER_FREE_LIMITS, newCount: 0 })
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards, reviewedTodayCount: 0 })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({
        ok: true,
        value: {
          blockingLimits: { vocabularyCards: { limit: PLAN_LIMITS.vocabularyCards }, vocabularyDailyReviews: null },
          newWordsResumeTomorrow: false,
          usage: { vocabularyCards: { remaining: 0 } },
        },
      })
    })

    it("Free で今日の新しい単語を 1 日の上限まで始め、まだ出ていない単語が残っていれば、新しい単語は明日また出る", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue({ ...COUNTS_OVER_FREE_LIMITS, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT })
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 100, reviewedTodayCount: 0 })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { blockingLimits: { vocabularyCards: null }, newWordsResumeTomorrow: true, todayNewCount: 0 } })
    })

    it("Pro は上限で切らず、上限を null にして使った数だけ返す", async () => {
      const { repo, userSubscriptionRepository, vocabularyRepository } = setup()
      userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ userId: USER.id }))
      vocabularyRepository.summarize.mockResolvedValue(COUNTS_OVER_FREE_LIMITS)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: PLAN_LIMITS.vocabularyCards, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews })

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({
        ok: true,
        value: {
          blockingLimits: { vocabularyCards: null, vocabularyDailyReviews: null },
          todayNewCount: VOCABULARY_DAILY_NEW_WORD_LIMIT,
          todayReviewCount: 50,
          usage: {
            vocabularyCards: { limit: null, remaining: null, used: PLAN_LIMITS.vocabularyCards },
            vocabularyDailyReviews: { limit: null, remaining: null, used: PLAN_LIMITS.vocabularyDailyReviews },
          },
        },
      })
    })

    it("購読の行が無くても、全員 Pro の期間（promoProUntil の前）なら上限で切らない", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockResolvedValue(COUNTS_OVER_FREE_LIMITS)
      vocabularyRepository.countCardsAndTodayReviews.mockResolvedValue({ cardCount: 0, reviewedTodayCount: PLAN_LIMITS.vocabularyDailyReviews })

      const result = await getVocabularySummary(USER.id, repo, { now: FIXED_NOW, promoProUntil: new Date("2027-01-01T00:00:00.000Z") })

      expect(result).toMatchObject({ ok: true, value: { todayReviewCount: 50, usage: { vocabularyDailyReviews: { limit: null } } } })
    })

    it("読み取りだけなので、タイムゾーンは primary を指定せずに読む（read replica から読む）", async () => {
      const { repo, userRepository } = setup()

      await getVocabularySummary(USER.id, repo, DEPS)

      expect(userRepository.findById.mock.calls).toEqual([[USER.id]])
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、単語帳のリポジトリを呼ばない", async () => {
      const { repo, userRepository, vocabularyRepository } = setup()
      userRepository.findById.mockResolvedValue(null)

      const result = await getVocabularySummary(USER.id, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 401, type: "UNAUTHORIZED" }, ok: false })
      expect(vocabularyRepository.summarize).not.toHaveBeenCalled()
      expect(vocabularyRepository.countCardsAndTodayReviews).not.toHaveBeenCalled()
    })

    it("リポジトリが throw したらそのまま reject する", async () => {
      const { repo, vocabularyRepository } = setup()
      vocabularyRepository.summarize.mockRejectedValue(new Error("Database connection failed"))

      await expect(getVocabularySummary(USER.id, repo, DEPS)).rejects.toThrow()
    })
  })
})
