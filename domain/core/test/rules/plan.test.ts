import { PLAN_LIMITS, PLANS } from "../../src/const/plan"
import { VOCABULARY_DAILY_NEW_WORD_LIMIT } from "../../src/const/vocabulary"
import {
  calculateRemainingDailyNewPassages,
  calculateTodayVocabularyCounts,
  findReachedVocabularyLimit,
  getEntitlements,
  isDailyNewPassageLimitReached,
  isPlan,
  isPlanAtLeast,
  isSamePlanPeriod,
  resolvePlan,
} from "../../src/rules/plan"
import { calculateTodayNewVocabularyCount } from "../../src/rules/vocabulary"
import type { UserSubscription } from "../../src/types/plan"

const NOW = new Date("2026-12-10T03:00:00.000Z")

/**
 * 2026-12-01 に始まった期限なしの Pro の購読を作り、overrides の項目で上書きする
 */
const buildSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  endsAt: null,
  note: null,
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-12-01T00:00:00.000Z"),
  userId: 7,
  createdAt: new Date("2026-12-01T00:00:00.000Z"),
  updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  ...overrides,
})

describe("resolvePlan", () => {
  describe("正常系", () => {
    it("行が無く全員 Pro の期間も無ければ Free", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: null })).toEqual({ endsAt: null, plan: "free" })
    })

    it("期限なしの Pro の行があれば、期限なしの Pro", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription() })).toEqual({ endsAt: null, plan: "pro" })
    })

    it("期限の前の Pro の行なら、その期限までの Pro", () => {
      const endsAt = new Date("2026-12-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("期限の 1 ミリ秒前は Pro", () => {
      const endsAt = new Date("2026-12-10T03:00:00.001Z")

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("始まる時刻ちょうどの行は Pro", () => {
      const subscription = buildSubscription({ startsAt: NOW })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("pro")
    })

    it("全員 Pro の期間の中なら、行が無くても期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: null })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と期限つきの Pro が重なれば、行の期限の方が遅いときは行の期限まで", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const endsAt = new Date("2027-03-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildSubscription({ endsAt }) })).toEqual({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間と期限つきの Pro が重なれば、期間の終わりの方が遅いときは期間の終わりまで", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const subscription = buildSubscription({ endsAt: new Date("2026-12-31T00:00:00.000Z") })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と期限なしの Pro が重なれば、期限なし", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildSubscription() })).toEqual({ endsAt: null, plan: "pro" })
    })

    it("全員 Pro の期間の中で行の期限が切れていれば、期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")
      const subscription = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })
  })

  describe("異常系", () => {
    it("期限を過ぎた行は Free", () => {
      const subscription = buildSubscription({ endsAt: new Date("2026-12-10T02:59:59.999Z") })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("期限ちょうどの時刻は Free", () => {
      const subscription = buildSubscription({ endsAt: NOW })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("始まる前の行は Free", () => {
      const subscription = buildSubscription({ startsAt: new Date("2026-12-10T03:00:00.001Z") })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("plan が free の行は Free", () => {
      const subscription = buildSubscription({ plan: "free" })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("全員 Pro の期間の終わりちょうどの時刻は、行が無ければ Free", () => {
      expect(resolvePlan({ now: NOW, promoProUntil: NOW, subscription: null })).toEqual({ endsAt: null, plan: "free" })
    })
  })
})

describe("getEntitlements", () => {
  describe("正常系", () => {
    it("Free は上限があり広告を出す", () => {
      expect(getEntitlements("free")).toEqual({
        canChangePlaybackRate: false,
        canFollowHighlight: false,
        canPlayByParagraph: false,
        canPracticeAllGrammarChapters: false,
        canSeeDetailedAnalytics: false,
        dailyNewPassageLimit: PLAN_LIMITS.dailyNewPassages,
        shouldShowAds: true,
        vocabularyCardLimit: PLAN_LIMITS.vocabularyCards,
        vocabularyDailyReviewLimit: PLAN_LIMITS.vocabularyDailyReviews,
      })
    })

    it("Pro は上限が無く広告を出さない", () => {
      expect(getEntitlements("pro")).toEqual({
        canChangePlaybackRate: true,
        canFollowHighlight: true,
        canPlayByParagraph: true,
        canPracticeAllGrammarChapters: true,
        canSeeDetailedAnalytics: true,
        dailyNewPassageLimit: null,
        shouldShowAds: false,
        vocabularyCardLimit: null,
        vocabularyDailyReviewLimit: null,
      })
    })

    it("返した値を書き換えても、次に返す値は変わらない", () => {
      const entitlements = getEntitlements("free")
      entitlements.dailyNewPassageLimit = 999

      expect(getEntitlements("free").dailyNewPassageLimit).toBe(PLAN_LIMITS.dailyNewPassages)
    })
  })
})

describe("isSamePlanPeriod", () => {
  const ENDS_AT = new Date("2027-01-31T00:00:00.000Z")

  describe("正常系", () => {
    it("プランが同じで、どちらも期限なしなら同じ", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "free" }, { endsAt: null, plan: "free" })).toBe(true)
      expect(isSamePlanPeriod({ endsAt: null, plan: "pro" }, { endsAt: null, plan: "pro" })).toBe(true)
    })

    it("プランが同じで、期限が同じ時刻なら同じ（別の Date でも）", () => {
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: new Date(ENDS_AT.getTime()), plan: "pro" })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("プランが違えば違う", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "free" }, { endsAt: null, plan: "pro" })).toBe(false)
    })

    it("同じプランでも期限が 1 ミリ秒でも違えば違う（延長）", () => {
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: new Date(ENDS_AT.getTime() + 1), plan: "pro" })).toBe(false)
    })

    it("同じプランでも、期限なしと期限つきは違う", () => {
      expect(isSamePlanPeriod({ endsAt: null, plan: "pro" }, { endsAt: ENDS_AT, plan: "pro" })).toBe(false)
      expect(isSamePlanPeriod({ endsAt: ENDS_AT, plan: "pro" }, { endsAt: null, plan: "pro" })).toBe(false)
    })
  })
})

describe("isPlanAtLeast", () => {
  describe("正常系", () => {
    it.each([
      ["free", "free", true],
      ["pro", "free", true],
      ["pro", "pro", true],
      ["free", "pro", false],
    ] as const)("%s は %s 以上か: %s", (plan, required, expected) => {
      expect(isPlanAtLeast(plan, required)).toBe(expected)
    })
  })
})

describe("isPlan", () => {
  describe("正常系", () => {
    it.each(PLANS)("%s はプランの値である", (value) => {
      expect(isPlan(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it.each(["", "premium", "Pro", "FREE"])("%j はプランの値ではない", (value) => {
      expect(isPlan(value)).toBe(false)
    })
  })
})

describe("isDailyNewPassageLimitReached", () => {
  const LIMIT = PLAN_LIMITS.dailyNewPassages

  describe("正常系", () => {
    it("前に挑戦の無い問題で、今日始めた新しい問題が上限ちょうどなら当たる（境界値）", () => {
      expect(isDailyNewPassageLimitReached({ hasAttemptedPassage: false, limit: LIMIT, usedCount: LIMIT })).toBe(true)
    })

    it("今日始めた新しい問題が上限の 1 つ手前なら当たらない（境界値）", () => {
      expect(isDailyNewPassageLimitReached({ hasAttemptedPassage: false, limit: LIMIT, usedCount: LIMIT - 1 })).toBe(false)
    })

    it("同時に始められて上限を超えていても当たる", () => {
      expect(isDailyNewPassageLimitReached({ hasAttemptedPassage: false, limit: LIMIT, usedCount: LIMIT + 1 })).toBe(true)
    })

    it("その問題に前の挑戦があれば（解き直し）、上限に達していても当たらない", () => {
      expect(isDailyNewPassageLimitReached({ hasAttemptedPassage: true, limit: LIMIT, usedCount: LIMIT })).toBe(false)
    })

    it("上限が無ければ（Pro）、いくつ始めていても当たらない", () => {
      expect(isDailyNewPassageLimitReached({ hasAttemptedPassage: false, limit: null, usedCount: 100 })).toBe(false)
    })
  })
})

describe("calculateRemainingDailyNewPassages", () => {
  describe("正常系", () => {
    it("上限から今日始めた新しい問題の数を引く", () => {
      expect(calculateRemainingDailyNewPassages({ limit: 2, usedCount: 1 })).toBe(1)
    })

    it("上限ちょうどなら 0（境界値）", () => {
      expect(calculateRemainingDailyNewPassages({ limit: 2, usedCount: 2 })).toBe(0)
    })

    it("同時に始められて上限を超えていても 0", () => {
      expect(calculateRemainingDailyNewPassages({ limit: 2, usedCount: 3 })).toBe(0)
    })
  })
})

describe("findReachedVocabularyLimit", () => {
  const FREE = getEntitlements("free")
  const PRO = getEntitlements("pro")
  const CARD_LIMIT = PLAN_LIMITS.vocabularyCards
  const REVIEW_LIMIT = PLAN_LIMITS.vocabularyDailyReviews

  describe("正常系", () => {
    it("Free で新しい単語に初めて答えるとき、カードが上限ちょうどなら、カードの数の上限に当たる（境界値）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: true, usage: { cardCount: CARD_LIMIT, reviewedTodayCount: 0 } }))
        .toEqual({ key: "vocabularyCards", limit: CARD_LIMIT, used: CARD_LIMIT })
    })

    it("Free で新しい単語に初めて答えるとき、カードが上限の 1 枚手前なら当たらない（境界値）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: true, usage: { cardCount: CARD_LIMIT - 1, reviewedTodayCount: 0 } })).toBeNull()
    })

    it("Free で作ってあるカードに答えるとき、今日の復習が上限ちょうどなら、1 日の復習の上限に当たる（境界値）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: false, usage: { cardCount: 0, reviewedTodayCount: REVIEW_LIMIT } }))
        .toEqual({ key: "vocabularyDailyReviews", limit: REVIEW_LIMIT, used: REVIEW_LIMIT })
    })

    it("Free で作ってあるカードに答えるとき、今日の復習が上限の 1 枚手前なら当たらない（境界値）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: false, usage: { cardCount: 0, reviewedTodayCount: REVIEW_LIMIT - 1 } })).toBeNull()
    })

    it("カードが上限でも、作ってあるカードの復習は当たらない（復習は 1 日の復習の上限だけで見る）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: false, usage: { cardCount: CARD_LIMIT, reviewedTodayCount: 0 } })).toBeNull()
    })

    it("今日の復習が上限でも、新しい単語への初めての答えは当たらない（新しい単語は 1 日の新しい単語の上限で数える）", () => {
      expect(findReachedVocabularyLimit({ entitlements: FREE, isNewCard: true, usage: { cardCount: 0, reviewedTodayCount: REVIEW_LIMIT } })).toBeNull()
    })

    it("Pro は上限が無いので、カードも今日の復習もいくつでも当たらない", () => {
      const usage = { cardCount: CARD_LIMIT * 10, reviewedTodayCount: REVIEW_LIMIT * 10 }
      expect(findReachedVocabularyLimit({ entitlements: PRO, isNewCard: true, usage })).toBeNull()
      expect(findReachedVocabularyLimit({ entitlements: PRO, isNewCard: false, usage })).toBeNull()
    })
  })
})

describe("calculateTodayVocabularyCounts", () => {
  const FREE = getEntitlements("free")
  const PRO = getEntitlements("pro")
  const CARD_LIMIT = PLAN_LIMITS.vocabularyCards
  const REVIEW_LIMIT = PLAN_LIMITS.vocabularyDailyReviews

  describe("正常系", () => {
    it.each([
      ["今日まだ復習していない", 0, REVIEW_LIMIT],
      ["上限まであと 1 枚", REVIEW_LIMIT - 1, 1],
      ["上限ちょうど", REVIEW_LIMIT, 0],
      ["同時の答えで上限を超えている", REVIEW_LIMIT + 1, 0],
    ])("Free で今日の復習が上限より多く、%s（今日答えた復習 %d 枚）なら、今日出す復習は %d 枚（境界値）", (_label, reviewedTodayCount, expected) => {
      const counts = calculateTodayVocabularyCounts({ dueCount: 50, entitlements: FREE, todayNewCount: 0, usage: { cardCount: 100, reviewedTodayCount } })
      expect(counts.todayReviewCount).toBe(expected)
    })

    it.each([
      ["上限まであと 1 枚", CARD_LIMIT - 1, 1],
      ["上限ちょうど", CARD_LIMIT, 0],
      ["Pro から Free に戻って上限を超えている", CARD_LIMIT + 50, 0],
    ])("Free でカードが %s（%d 枚）なら、今日出す新しい単語は %d 語（境界値）", (_label, cardCount, expected) => {
      const counts = calculateTodayVocabularyCounts({ dueCount: 0, entitlements: FREE, todayNewCount: 20, usage: { cardCount, reviewedTodayCount: 0 } })
      expect(counts.todayNewCount).toBe(expected)
    })

    it("Free で上限の残りの方が多ければ、今日の復習と今日出す新しい単語をそのまま返す", () => {
      expect(calculateTodayVocabularyCounts({ dueCount: 3, entitlements: FREE, todayNewCount: 4, usage: { cardCount: 10, reviewedTodayCount: 2 } }))
        .toEqual({ todayNewCount: 4, todayReviewCount: 3 })
    })

    it("Pro は上限で切らない", () => {
      expect(calculateTodayVocabularyCounts({ dueCount: 80, entitlements: PRO, todayNewCount: 20, usage: { cardCount: CARD_LIMIT * 2, reviewedTodayCount: REVIEW_LIMIT * 2 } }))
        .toEqual({ todayNewCount: 20, todayReviewCount: 80 })
    })
  })

  describe("1 日の新しい単語の上限（VOCABULARY_DAILY_NEW_WORD_LIMIT）と両方が効く", () => {
    /**
     * 新しい単語は、1 日の新しい単語の上限の残りと、カードの数の上限の残りの少ない方まで出す
     */
    it.each([
      ["カードの残り（5 枚）の方が少なければカードの残りまで", CARD_LIMIT - 5, 3, 5],
      ["1 日の新しい単語の残り（2 語）の方が少なければその残りまで", CARD_LIMIT - 10, VOCABULARY_DAILY_NEW_WORD_LIMIT - 2, 2],
      ["1 日の新しい単語を上限まで始めていれば、カードの残りがあっても 0", CARD_LIMIT - 10, VOCABULARY_DAILY_NEW_WORD_LIMIT, 0],
    ])("Free で%s", (_label, cardCount, newStartedTodayCount, expected) => {
      const todayNewCount = calculateTodayNewVocabularyCount({ newCount: 300, newStartedTodayCount })
      const counts = calculateTodayVocabularyCounts({ dueCount: 0, entitlements: FREE, todayNewCount, usage: { cardCount, reviewedTodayCount: 0 } })
      expect(counts.todayNewCount).toBe(expected)
    })

    it("新しい単語を 1 日の上限まで始めた日でも、復習は 1 日の復習の上限の残りまで出す（2 つの上限は互いに数えない）", () => {
      const todayNewCount = calculateTodayNewVocabularyCount({ newCount: 300, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT })
      expect(calculateTodayVocabularyCounts({ dueCount: 30, entitlements: FREE, todayNewCount, usage: { cardCount: 100, reviewedTodayCount: 5 } }))
        .toEqual({ todayNewCount: 0, todayReviewCount: REVIEW_LIMIT - 5 })
    })
  })
})
