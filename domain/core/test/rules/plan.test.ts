import {
  CHECKOUT_SESSION_LIFETIME_MINUTES,
  PAYMENT_FAILURE_GRACE_DAYS,
  PLAN_LIMITS,
  PLANS,
  PROMO_ENDING_NOTICE_DAYS,
  SUBSCRIPTION_RENEWAL_GRACE_DAYS,
  TRIAL_ENDING_NOTICE_DAYS,
  YEARLY_TRIAL_DAYS,
} from "../../src/const/plan"
import { VOCABULARY_DAILY_NEW_WORD_LIMIT } from "../../src/const/vocabulary"
import {
  calculateRemainingDailyNewPassages,
  calculateTodayVocabularyCounts,
  decideCheckoutTrialEndsAt,
  findActivePromoEndsAt,
  findCheckoutBlockReason,
  findReachedVocabularyLimit,
  getEntitlements,
  isDailyNewPassageLimitReached,
  isPlan,
  isPlanAtLeast,
  isPromoOnlyPro,
  isSamePlanPeriod,
  isSubscriptionStatus,
  judgeTodayVocabularyLimits,
  resolvePlan,
  shouldShowPromoEndingNotice,
  shouldShowTrialEndingNotice,
  shouldSyncStripeSubscription,
} from "../../src/rules/plan"
import { calculateTodayNewVocabularyCount } from "../../src/rules/vocabulary"
import type { UserSubscription } from "../../src/types/plan"

const NOW = new Date("2026-12-10T03:00:00.000Z")

/**
 * 2026-12-01 に始まった期限なしの Pro の購読を作り、overrides の項目で上書きする
 */
const buildSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription => ({
  id: 1,
  billingInterval: null,
  cancelAtPeriodEnd: false,
  endsAt: null,
  note: null,
  plan: "pro",
  source: "manual",
  startsAt: new Date("2026-12-01T00:00:00.000Z"),
  status: "active",
  stripeSubscriptionId: null,
  trialEndsAt: null,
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

describe("resolvePlan（Stripe の購読の状態）", () => {
  const MILLISECONDS_PER_DAY = 86_400_000
  const PERIOD_STARTS_AT = new Date("2026-12-05T00:00:00.000Z")
  const PERIOD_ENDS_AT = new Date("2027-01-05T00:00:00.000Z")
  const GRACE_ENDS_AT = new Date(PERIOD_STARTS_AT.getTime() + PAYMENT_FAILURE_GRACE_DAYS * MILLISECONDS_PER_DAY)
  const RENEWAL_GRACE_ENDS_AT = new Date(PERIOD_ENDS_AT.getTime() + SUBSCRIPTION_RENEWAL_GRACE_DAYS * MILLISECONDS_PER_DAY)

  /**
   * 2026-12-05 から 2027-01-05 までの請求の期間の、Stripe の購読の行を作り、overrides の項目で上書きする
   */
  const buildStripeSubscription = (overrides: Partial<UserSubscription> = {}): UserSubscription =>
    buildSubscription({
      billingInterval: "month",
      endsAt: PERIOD_ENDS_AT,
      source: "stripe",
      startsAt: PERIOD_STARTS_AT,
      stripeSubscriptionId: "sub_1",
      ...overrides,
    })

  describe("正常系", () => {
    it("更新する active は、請求の期間の終わりの後も、更新の余裕の日数の 1 ミリ秒前まで Pro で、終わりは余裕の終わり（境界値）", () => {
      const now = new Date(RENEWAL_GRACE_ENDS_AT.getTime() - 1)

      expect(resolvePlan({ now, promoProUntil: null, subscription: buildStripeSubscription() })).toEqual({ endsAt: RENEWAL_GRACE_ENDS_AT, plan: "pro" })
    })

    it("active で解約を予約していれば、余裕を持たせず請求の期間の終わりまで Pro", () => {
      const subscription = buildStripeSubscription({ cancelAtPeriodEnd: true })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: PERIOD_ENDS_AT, plan: "pro" })
    })

    it("trialing は体験の終わりの後も、更新の余裕の日数の 1 ミリ秒前まで Pro（境界値）", () => {
      const subscription = buildStripeSubscription({ status: "trialing", trialEndsAt: PERIOD_ENDS_AT })
      const now = new Date(RENEWAL_GRACE_ENDS_AT.getTime() - 1)

      expect(resolvePlan({ now, promoProUntil: null, subscription })).toEqual({ endsAt: RENEWAL_GRACE_ENDS_AT, plan: "pro" })
    })

    it("手で付けた期限つきの Pro には、更新の余裕を持たせない", () => {
      const subscription = buildSubscription({ endsAt: PERIOD_ENDS_AT })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: PERIOD_ENDS_AT, plan: "pro" })
    })

    it("past_due は、期間の始まりから猶予の日数の 1 ミリ秒前まで Pro で、終わりは猶予の終わり（境界値）", () => {
      const subscription = buildStripeSubscription({ status: "past_due" })
      const now = new Date(GRACE_ENDS_AT.getTime() - 1)

      expect(resolvePlan({ now, promoProUntil: null, subscription })).toEqual({ endsAt: GRACE_ENDS_AT, plan: "pro" })
    })

    it("past_due で請求の期間の終わりが猶予の終わりより前なら、Pro の終わりは期間の終わり", () => {
      const endsAt = new Date(GRACE_ENDS_AT.getTime() - MILLISECONDS_PER_DAY)
      const subscription = buildStripeSubscription({ endsAt, status: "past_due" })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間と active が重なれば、期限の遅い方まで Pro", () => {
      const promoProUntil = new Date("2026-12-31T00:00:00.000Z")

      expect(resolvePlan({ now: NOW, promoProUntil, subscription: buildStripeSubscription() })).toEqual({ endsAt: RENEWAL_GRACE_ENDS_AT, plan: "pro" })
    })

    it("全員 Pro の期間の中なら、canceled の行でも期間の終わりまで Pro", () => {
      const promoProUntil = new Date("2026-12-31T00:00:00.000Z")
      const subscription = buildStripeSubscription({ status: "canceled" })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: promoProUntil, plan: "pro" })
    })

    it("全員 Pro の期間と猶予の中の past_due が重なれば、期限の遅い方（猶予の終わり）まで Pro", () => {
      const promoProUntil = new Date(GRACE_ENDS_AT.getTime() - 1)
      const subscription = buildStripeSubscription({ status: "past_due" })

      expect(resolvePlan({ now: NOW, promoProUntil, subscription })).toEqual({ endsAt: GRACE_ENDS_AT, plan: "pro" })
    })
  })

  describe("異常系", () => {
    it("past_due は、猶予の終わりちょうどから Free（境界値）", () => {
      const subscription = buildStripeSubscription({ status: "past_due" })

      expect(resolvePlan({ now: GRACE_ENDS_AT, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("trialing で解約を予約したら、体験の終わりの前でも Free", () => {
      const subscription = buildStripeSubscription({ cancelAtPeriodEnd: true, status: "trialing", trialEndsAt: PERIOD_ENDS_AT })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("更新する active でも、更新の余裕の終わりちょうどから Free（境界値）", () => {
      expect(resolvePlan({ now: RENEWAL_GRACE_ENDS_AT, promoProUntil: null, subscription: buildStripeSubscription() }).plan).toBe("free")
    })

    it("解約を予約した active は、請求の期間の終わりちょうどから Free（境界値）", () => {
      const subscription = buildStripeSubscription({ cancelAtPeriodEnd: true })

      expect(resolvePlan({ now: PERIOD_ENDS_AT, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it("past_due には更新の余裕を持たせず、請求の期間の終わりちょうどから Free（境界値）", () => {
      const endsAt = new Date(GRACE_ENDS_AT.getTime() - MILLISECONDS_PER_DAY)
      const subscription = buildStripeSubscription({ endsAt, status: "past_due" })

      expect(resolvePlan({ now: endsAt, promoProUntil: null, subscription }).plan).toBe("free")
    })

    it.each(["canceled", "incomplete", "incomplete_expired", "paused", "unpaid"] as const)("%s は請求の期間の中でも Free", (status) => {
      const subscription = buildStripeSubscription({ status })

      expect(resolvePlan({ now: NOW, promoProUntil: null, subscription })).toEqual({ endsAt: null, plan: "free" })
    })

    it("全員 Pro の期間の終わりちょうどの時刻は、canceled の行なら Free（境界値）", () => {
      const subscription = buildStripeSubscription({ status: "canceled" })

      expect(resolvePlan({ now: NOW, promoProUntil: NOW, subscription })).toEqual({ endsAt: null, plan: "free" })
    })
  })
})

describe("findCheckoutBlockReason", () => {
  const ONGOING = buildSubscription({ source: "stripe", status: "active", stripeSubscriptionId: "sub_1" })

  describe("正常系", () => {
    it("購読が無く全員 Pro の期間も無ければ、始められる（null）", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: null })).toBeNull()
    })

    it("全員 Pro の期間の終わりちょうどなら、始められる（境界値）", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: NOW, subscription: null })).toBeNull()
    })

    it.each(["canceled", "incomplete", "incomplete_expired", "paused", "unpaid"] as const)("決済の購読が %s なら、始められる", (status) => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: { ...ONGOING, status } })).toBeNull()
    })

    it("手で付けた Pro の期限ちょうどなら、始められる（境界値）", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt: NOW }) })).toBeNull()
    })

    it("手で付けた Pro が始まる 1 ミリ秒前なら、始められる（境界値）", () => {
      const startsAt = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription({ startsAt }) })).toBeNull()
    })

    it("手で付けた行が Free なら、始められる", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription({ plan: "free" }) })).toBeNull()
    })
  })

  describe("異常系", () => {
    it("全員 Pro の期間の終わりの 1 ミリ秒前なら promoPeriod（境界値）", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil, subscription: null })).toBe("promoPeriod")
    })

    it("決済をつないでいなければ billingUnavailable", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: false, now: NOW, promoProUntil: null, subscription: null })).toBe("billingUnavailable")
    })

    it("決済をつないでいなくても、全員 Pro の期間の中なら promoPeriod（理由が重なれば先のもの）", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: false, now: NOW, promoProUntil, subscription: null })).toBe("promoPeriod")
    })

    it.each(["active", "past_due", "trialing"] as const)("決済の購読が %s なら subscriptionOngoing", (status) => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: { ...ONGOING, status } })).toBe("subscriptionOngoing")
    })

    it("全員 Pro の期間の中でも、決済の購読が支払いの続いている状態なら subscriptionOngoing（理由が重なれば先のもの）", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil, subscription: ONGOING })).toBe("subscriptionOngoing")
    })

    it("期限なしの手で付けた Pro なら manualPro", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription() })).toBe("manualPro")
    })

    it("手で付けた Pro の期限の 1 ミリ秒前なら manualPro（境界値）", () => {
      const endsAt = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription({ endsAt }) })).toBe("manualPro")
    })

    it("手で付けた Pro が始まった時刻ちょうどなら manualPro（境界値）", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil: null, subscription: buildSubscription({ startsAt: NOW }) })).toBe("manualPro")
    })

    it("全員 Pro の期間の中でも、手で付けた Pro なら manualPro（理由が重なれば先のもの）", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil, subscription: buildSubscription() })).toBe("manualPro")
    })

    it("決済をつないでいなくても、手で付けた Pro なら manualPro（理由が重なれば先のもの）", () => {
      expect(findCheckoutBlockReason({ isBillingEnabled: false, now: NOW, promoProUntil: null, subscription: buildSubscription() })).toBe("manualPro")
    })

    it("全員 Pro の期間の中で、手で付けた Pro の期限が過ぎていれば promoPeriod", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findCheckoutBlockReason({ isBillingEnabled: true, now: NOW, promoProUntil, subscription: buildSubscription({ endsAt: NOW }) })).toBe("promoPeriod")
    })
  })
})

describe("findActivePromoEndsAt", () => {
  describe("正常系", () => {
    it("全員 Pro の期間の終わりの 1 ミリ秒前なら、期間の終わりを返す（境界値）", () => {
      const promoProUntil = new Date(NOW.getTime() + 1)

      expect(findActivePromoEndsAt({ now: NOW, promoProUntil })).toEqual(promoProUntil)
    })
  })

  describe("異常系", () => {
    it("全員 Pro の期間の終わりちょうどなら null（境界値）", () => {
      expect(findActivePromoEndsAt({ now: NOW, promoProUntil: NOW })).toBeNull()
    })

    it("全員 Pro の期間が無ければ null", () => {
      expect(findActivePromoEndsAt({ now: NOW, promoProUntil: null })).toBeNull()
    })
  })
})

describe("isPromoOnlyPro", () => {
  const PROMO_PRO_UNTIL = new Date("2027-01-31T15:00:00.000Z")

  describe("正常系", () => {
    it("全員 Pro の期間の中で購読の行が無ければ true", () => {
      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(true)
    })

    it("全員 Pro の期間の終わりの 1 ミリ秒前なら true（境界値）", () => {
      expect(isPromoOnlyPro({ now: new Date(PROMO_PRO_UNTIL.getTime() - 1), promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(true)
    })

    it("全員 Pro の期間の中で、canceled の行・期限を過ぎた手の Pro の行は Pro にならないので true", () => {
      const canceled = buildSubscription({ endsAt: new Date("2027-01-05T00:00:00.000Z"), source: "stripe", status: "canceled", stripeSubscriptionId: "sub_1" })
      const expiredManual = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: canceled })).toBe(true)
      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: expiredManual })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("全員 Pro の期間が無いか、期間を過ぎていれば、購読の行が無くても false", () => {
      expect(isPromoOnlyPro({ now: NOW, promoProUntil: null, subscription: null })).toBe(false)
      expect(isPromoOnlyPro({ now: NOW, promoProUntil: new Date("2026-12-01T00:00:00.000Z"), subscription: null })).toBe(false)
    })

    it("全員 Pro の期間の終わりちょうどなら false（境界値）", () => {
      expect(isPromoOnlyPro({ now: PROMO_PRO_UNTIL, promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(false)
    })

    it("全員 Pro の期間の中でも、手で付けた期限なしの Pro と、期間より先に終わる手の Pro は false", () => {
      const unlimitedManual = buildSubscription()
      const manualEndingBeforePromo = buildSubscription({ endsAt: new Date("2026-12-20T00:00:00.000Z") })

      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: unlimitedManual })).toBe(false)
      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: manualEndingBeforePromo })).toBe(false)
    })

    it.each(["active", "trialing"] as const)("全員 Pro の期間の中でも、決済の購読が %s なら false", (status) => {
      const stripeSubscription = buildSubscription({
        billingInterval: "month",
        endsAt: new Date("2027-01-05T00:00:00.000Z"),
        source: "stripe",
        status,
        stripeSubscriptionId: "sub_1",
      })

      expect(isPromoOnlyPro({ now: NOW, promoProUntil: PROMO_PRO_UNTIL, subscription: stripeSubscription })).toBe(false)
    })
  })
})

describe("shouldShowPromoEndingNotice", () => {
  const MILLISECONDS_PER_DAY = 86_400_000
  const PROMO_PRO_UNTIL = new Date("2027-01-31T15:00:00.000Z")
  const NOTICE_STARTS_AT = new Date(PROMO_PRO_UNTIL.getTime() - PROMO_ENDING_NOTICE_DAYS * MILLISECONDS_PER_DAY)

  describe("正常系", () => {
    it("全員 Pro の期間だけで Pro の人に、終わる 14 日前ちょうどから知らせる（境界値）", () => {
      expect(PROMO_ENDING_NOTICE_DAYS).toBe(14)
      expect(shouldShowPromoEndingNotice({ now: NOTICE_STARTS_AT, promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(true)
    })

    it("終わりの 1 ミリ秒前まで知らせる（境界値）", () => {
      expect(shouldShowPromoEndingNotice({ now: new Date(PROMO_PRO_UNTIL.getTime() - 1), promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(true)
    })

    it("期間の中で、canceled の行・期限を過ぎた手の Pro の行は Pro にならないので知らせる", () => {
      const now = new Date(PROMO_PRO_UNTIL.getTime() - 3 * MILLISECONDS_PER_DAY)
      const canceled = buildSubscription({ endsAt: new Date("2027-01-05T00:00:00.000Z"), source: "stripe", status: "canceled", stripeSubscriptionId: "sub_1" })
      const expiredManual = buildSubscription({ endsAt: new Date("2026-12-05T00:00:00.000Z") })

      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: canceled })).toBe(true)
      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: expiredManual })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("終わる 14 日前の 1 ミリ秒前は知らせない（境界値）", () => {
      expect(shouldShowPromoEndingNotice({ now: new Date(NOTICE_STARTS_AT.getTime() - 1), promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(false)
    })

    it("終わる 15 日前は知らせない", () => {
      const now = new Date(PROMO_PRO_UNTIL.getTime() - 15 * MILLISECONDS_PER_DAY)

      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(false)
    })

    it("終わりちょうどと、過ぎた後は知らせない（境界値）", () => {
      expect(shouldShowPromoEndingNotice({ now: PROMO_PRO_UNTIL, promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(false)
      expect(shouldShowPromoEndingNotice({ now: new Date(PROMO_PRO_UNTIL.getTime() + MILLISECONDS_PER_DAY), promoProUntil: PROMO_PRO_UNTIL, subscription: null })).toBe(false)
    })

    it("全員 Pro の期間が無ければ知らせない", () => {
      expect(shouldShowPromoEndingNotice({ now: NOW, promoProUntil: null, subscription: null })).toBe(false)
    })

    it("終わる 14 日前からでも、手で付けた Pro（期限なし・期間より先に終わる）の人には知らせない", () => {
      const now = new Date(PROMO_PRO_UNTIL.getTime() - 3 * MILLISECONDS_PER_DAY)
      const unlimitedManual = buildSubscription()
      const manualEndingBeforePromo = buildSubscription({ endsAt: new Date(PROMO_PRO_UNTIL.getTime() - MILLISECONDS_PER_DAY) })

      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: unlimitedManual })).toBe(false)
      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: manualEndingBeforePromo })).toBe(false)
    })

    it.each(["active", "trialing"] as const)("終わる 14 日前からでも、決済の購読が %s の人には知らせない", (status) => {
      const now = new Date(PROMO_PRO_UNTIL.getTime() - 3 * MILLISECONDS_PER_DAY)
      const stripeSubscription = buildSubscription({
        billingInterval: "month",
        endsAt: new Date("2027-02-25T00:00:00.000Z"),
        source: "stripe",
        status,
        stripeSubscriptionId: "sub_1",
      })

      expect(shouldShowPromoEndingNotice({ now, promoProUntil: PROMO_PRO_UNTIL, subscription: stripeSubscription })).toBe(false)
    })
  })
})

describe("shouldShowTrialEndingNotice", () => {
  const MILLISECONDS_PER_DAY = 86_400_000
  const TRIAL_ENDS_AT = new Date("2027-01-07T06:20:00.000Z")
  const NOTICE_STARTS_AT = new Date(TRIAL_ENDS_AT.getTime() - TRIAL_ENDING_NOTICE_DAYS * MILLISECONDS_PER_DAY)
  const trialingSubscription = buildSubscription({
    billingInterval: "year",
    endsAt: TRIAL_ENDS_AT,
    source: "stripe",
    startsAt: new Date("2026-12-31T05:20:00.000Z"),
    status: "trialing",
    stripeSubscriptionId: "sub_1",
    trialEndsAt: TRIAL_ENDS_AT,
  })

  describe("正常系", () => {
    it("体験中の決済の購読に、体験の終わる 3 日前ちょうどから知らせる（境界値）", () => {
      expect(TRIAL_ENDING_NOTICE_DAYS).toBe(3)
      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription: trialingSubscription })).toBe(true)
    })

    it("体験の終わりの 1 ミリ秒前まで知らせる（境界値）", () => {
      expect(shouldShowTrialEndingNotice({ now: new Date(TRIAL_ENDS_AT.getTime() - 1), subscription: trialingSubscription })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("体験の終わる 3 日前の 1 ミリ秒前は知らせない（境界値）", () => {
      expect(shouldShowTrialEndingNotice({ now: new Date(NOTICE_STARTS_AT.getTime() - 1), subscription: trialingSubscription })).toBe(false)
    })

    it("体験の終わりちょうどと、過ぎた後（webhook が届く前で trialing のまま）は知らせない（境界値）", () => {
      expect(shouldShowTrialEndingNotice({ now: TRIAL_ENDS_AT, subscription: trialingSubscription })).toBe(false)
      expect(shouldShowTrialEndingNotice({ now: new Date(TRIAL_ENDS_AT.getTime() + MILLISECONDS_PER_DAY), subscription: trialingSubscription })).toBe(false)
    })

    it("体験の途中で解約を予約した購読には知らせない", () => {
      const subscription = { ...trialingSubscription, cancelAtPeriodEnd: true }

      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription })).toBe(false)
    })

    it.each(["active", "past_due", "canceled"] as const)("体験中でない（%s）購読には知らせない", (status) => {
      const subscription = { ...trialingSubscription, status }

      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription })).toBe(false)
    })

    it("体験の終わりの無い購読と、購読の行が無い人には知らせない", () => {
      const subscription = { ...trialingSubscription, trialEndsAt: null }

      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription })).toBe(false)
      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription: null })).toBe(false)
    })

    it("手で付けた行には知らせない", () => {
      const subscription = { ...trialingSubscription, source: "manual" as const, stripeSubscriptionId: null }

      expect(shouldShowTrialEndingNotice({ now: NOTICE_STARTS_AT, subscription })).toBe(false)
    })
  })
})

describe("decideCheckoutTrialEndsAt", () => {
  describe("正常系", () => {
    it("年額で体験をまだ使っていなければ、体験の日数と Session を開いておける分数の後に体験が終わる", () => {
      expect(decideCheckoutTrialEndsAt({ interval: "year", now: NOW, trialUsedAt: null }))
        .toEqual(new Date(NOW.getTime() + YEARLY_TRIAL_DAYS * 86_400_000 + CHECKOUT_SESSION_LIFETIME_MINUTES * 60_000))
    })
  })

  describe("異常系", () => {
    it("年額でも、体験を使ったことがあれば体験なし（2 回目）", () => {
      expect(decideCheckoutTrialEndsAt({ interval: "year", now: NOW, trialUsedAt: new Date("2026-11-01T00:00:00.000Z") })).toBeNull()
    })

    it("月額は体験なし", () => {
      expect(decideCheckoutTrialEndsAt({ interval: "month", now: NOW, trialUsedAt: null })).toBeNull()
    })
  })
})

describe("shouldSyncStripeSubscription", () => {
  describe("正常系", () => {
    it("行が無ければ、どの状態でも書き換える", () => {
      expect(shouldSyncStripeSubscription({ current: null, incoming: { id: "sub_1", status: "canceled" } })).toBe(true)
    })

    it("行が同じ購読を指すなら、終わった状態でも書き換える", () => {
      expect(shouldSyncStripeSubscription({ current: { stripeSubscriptionId: "sub_1" }, incoming: { id: "sub_1", status: "canceled" } })).toBe(true)
    })

    it("別の購読でも、支払いの続いている状態なら書き換える", () => {
      expect(shouldSyncStripeSubscription({ current: { stripeSubscriptionId: "sub_old" }, incoming: { id: "sub_new", status: "active" } })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("今の行と別の、終わった購読の知らせなら書き換えない", () => {
      expect(shouldSyncStripeSubscription({ current: { stripeSubscriptionId: "sub_new" }, incoming: { id: "sub_old", status: "canceled" } })).toBe(false)
    })

    it("手で付けた行（Stripe の購読が無い）は、支払いの続いていない購読の知らせで書き換えない", () => {
      expect(shouldSyncStripeSubscription({ current: { stripeSubscriptionId: null }, incoming: { id: "sub_1", status: "incomplete" } })).toBe(false)
    })
  })
})

describe("isSubscriptionStatus", () => {
  describe("正常系", () => {
    it.each(["active", "trialing", "past_due", "canceled"])("%s は購読の状態", (value) => {
      expect(isSubscriptionStatus(value)).toBe(true)
    })
  })

  describe("異常系", () => {
    it("知らない値は購読の状態でない", () => {
      expect(isSubscriptionStatus("expired")).toBe(false)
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
    // 新しい単語は、1 日の新しい単語の上限の残りと、カードの数の上限の残りの少ない方まで出す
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

describe("judgeTodayVocabularyLimits", () => {
  const FREE = getEntitlements("free")
  const PRO = getEntitlements("pro")
  const CARD_LIMIT = PLAN_LIMITS.vocabularyCards
  const REVIEW_LIMIT = PLAN_LIMITS.vocabularyDailyReviews
  /**
   * 今日の復習とまだ出ていない単語が残り、今日まだ新しい単語を始めていない
   */
  const COUNTS = { dueCount: 30, newCount: 40, newStartedTodayCount: 0 }

  describe("正常系", () => {
    it("Free で上限に達していなければ何も止めず、上限までの残りを返す", () => {
      expect(judgeTodayVocabularyLimits({ counts: COUNTS, entitlements: FREE, usage: { cardCount: 150, reviewedTodayCount: 5 } })).toEqual({
        blockingLimits: { vocabularyCards: null, vocabularyDailyReviews: null },
        newWordsResumeTomorrow: false,
        remaining: { vocabularyCards: CARD_LIMIT - 150, vocabularyDailyReviews: REVIEW_LIMIT - 5 },
      })
    })

    it.each([
      ["上限の 1 枚手前なら止めない", CARD_LIMIT - 1, null, 1],
      ["上限ちょうどなら止める", CARD_LIMIT, { limit: CARD_LIMIT }, 0],
      ["Pro から Free に戻って上限を超えていても、残りは 0", CARD_LIMIT + 50, { limit: CARD_LIMIT }, 0],
    ])("Free でカードが%s（%d 枚。境界値）", (_label, cardCount, expected, remaining) => {
      const status = judgeTodayVocabularyLimits({ counts: COUNTS, entitlements: FREE, usage: { cardCount, reviewedTodayCount: 0 } })
      expect(status.blockingLimits.vocabularyCards).toEqual(expected)
      expect(status.remaining.vocabularyCards).toBe(remaining)
    })

    it("Free でカードが上限なら、まだ出ていない単語が 0 語でも止める（問題を解いて増えた単語もカードにできない）", () => {
      const status = judgeTodayVocabularyLimits({ counts: { ...COUNTS, newCount: 0 }, entitlements: FREE, usage: { cardCount: CARD_LIMIT, reviewedTodayCount: 0 } })
      expect(status.blockingLimits.vocabularyCards).toEqual({ limit: CARD_LIMIT })
    })

    it.each([
      ["上限の 1 枚手前なら止めない", REVIEW_LIMIT - 1, null, 1],
      ["上限ちょうどなら止める", REVIEW_LIMIT, { limit: REVIEW_LIMIT }, 0],
    ])("Free で今日の復習が残り、今日答えた復習が%s（%d 枚。境界値）", (_label, reviewedTodayCount, expected, remaining) => {
      const status = judgeTodayVocabularyLimits({ counts: COUNTS, entitlements: FREE, usage: { cardCount: 100, reviewedTodayCount } })
      expect(status.blockingLimits.vocabularyDailyReviews).toEqual(expected)
      expect(status.remaining.vocabularyDailyReviews).toBe(remaining)
    })

    it("Free で今日答えた復習が上限でも、今日の復習が残っていなければ止めない（明日に回すものが無い）", () => {
      const status = judgeTodayVocabularyLimits({ counts: { ...COUNTS, dueCount: 0 }, entitlements: FREE, usage: { cardCount: 100, reviewedTodayCount: REVIEW_LIMIT } })
      expect(status.blockingLimits.vocabularyDailyReviews).toBeNull()
    })

    it.each([
      ["1 日の上限まで始め、まだ出ていない単語が残れば true", { newCount: 40, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT }, 100, true],
      ["1 日の上限の 1 語手前なら、今日まだ出るので false", { newCount: 40, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT - 1 }, 100, false],
      ["まだ出ていない単語が無ければ false", { newCount: 0, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT }, 100, false],
      ["Free のカードの数の上限で止めている日は、明日も出ないので false", { newCount: 40, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT }, CARD_LIMIT, false],
    ])("新しい単語が明日また出るか：%s", (_label, newCounts, cardCount, expected) => {
      const status = judgeTodayVocabularyLimits({ counts: { dueCount: 0, ...newCounts }, entitlements: FREE, usage: { cardCount, reviewedTodayCount: 0 } })
      expect(status.newWordsResumeTomorrow).toBe(expected)
    })

    it("Pro は上限が無いので何も止めず、残りは null。1 日の新しい単語の上限まで始めた日は、カードが何枚でも新しい単語が明日また出る", () => {
      const usage = { cardCount: CARD_LIMIT * 10, reviewedTodayCount: REVIEW_LIMIT * 10 }
      expect(judgeTodayVocabularyLimits({ counts: { ...COUNTS, newStartedTodayCount: VOCABULARY_DAILY_NEW_WORD_LIMIT }, entitlements: PRO, usage })).toEqual({
        blockingLimits: { vocabularyCards: null, vocabularyDailyReviews: null },
        newWordsResumeTomorrow: true,
        remaining: { vocabularyCards: null, vocabularyDailyReviews: null },
      })
    })
  })
})
