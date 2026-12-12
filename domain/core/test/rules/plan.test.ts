import { PLAN_LIMITS, PLANS } from "../../src/const/plan"
import {
  calculateRemainingDailyNewPassages,
  getEntitlements,
  isDailyNewPassageLimitReached,
  isPlan,
  isPlanAtLeast,
  isSamePlanPeriod,
  resolvePlan,
} from "../../src/rules/plan"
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
