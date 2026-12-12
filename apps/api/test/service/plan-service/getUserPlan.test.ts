import { getEntitlements, PLAN_LIMITS } from "@repo/domain"

import { getUserPlan } from "../../../src/service/plan-service"

import {
  buildUserSubscription,
  createMockReadingAttemptRepository,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
  USER,
} from "./fixtures"

/**
 * 今のプランに依らず同じ、すべてのプランとできること
 */
const ALL_PLANS = [
  { entitlements: getEntitlements("free"), plan: "free" },
  { entitlements: getEntitlements("pro"), plan: "pro" },
]

/**
 * ReadingAttemptRepository・UserRepository・UserSubscriptionRepository の mock を持つ repo を作る
 */
const setup = () => ({
  readingAttemptRepository: createMockReadingAttemptRepository(),
  userRepository: createMockUserRepository(),
  userSubscriptionRepository: createMockUserSubscriptionRepository(),
})

describe("getUserPlan", () => {
  describe("正常系", () => {
    it("行が無ければ Free で、今日の新しい問題の数を上限と一緒に返す", async () => {
      const repo = setup()
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(1)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({
        ok: true,
        value: {
          endsAt: null,
          entitlements: getEntitlements("free"),
          plan: "free",
          plans: ALL_PLANS,
          usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 1 } },
        },
      })
      expect(repo.userSubscriptionRepository.findByUserId).toHaveBeenCalledWith(USER.id)
    })

    it("今の時刻とユーザーのタイムゾーンを渡して、その日の新しい問題を数える", async () => {
      const repo = setup()

      await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "Asia/Tokyo",
      })
    })

    it("ほかのタイムゾーンのユーザーは、そのタイムゾーンを渡す", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue({ ...USER, timezone: "America/Los_Angeles" })

      await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).toHaveBeenCalledWith(USER.id, {
        now: FIXED_NOW,
        timeZone: "America/Los_Angeles",
      })
    })

    it("Pro の行があれば Pro で、上限は null。今日の新しい問題も数える", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())
      repo.readingAttemptRepository.countNewPassagesStartedOn.mockResolvedValue(3)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result).toEqual({
        ok: true,
        value: {
          endsAt: null,
          entitlements: getEntitlements("pro"),
          plan: "pro",
          plans: ALL_PLANS,
          usage: { dailyNewPassages: { limit: null, used: 3 } },
        },
      })
    })

    it("期限つきの Pro なら、その期限を返す", async () => {
      const repo = setup()
      const endsAt = new Date("2027-01-31T00:00:00.000Z")
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt }))

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toMatchObject({ endsAt, plan: "pro" })
    })

    it("全員 Pro の期間の中なら、行が無くても Pro で期間の終わりを返す", async () => {
      const repo = setup()
      const promoProUntil = new Date("2027-01-31T00:00:00.000Z")

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil })

      expect(result.ok && result.value).toMatchObject({
        endsAt: promoProUntil,
        plan: "pro",
        usage: { dailyNewPassages: { limit: null, used: 0 } },
      })
    })
  })

  describe("異常系", () => {
    it("ユーザーが無ければ 401 で、プランも数も読まない", async () => {
      const repo = setup()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok).toBe(false)
      if (!result.ok) expect(result.error.statusCode).toBe(401)
      expect(repo.userSubscriptionRepository.findByUserId).not.toHaveBeenCalled()
      expect(repo.readingAttemptRepository.countNewPassagesStartedOn).not.toHaveBeenCalled()
    })

    it("期限を過ぎた行は Free", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ endsAt: new Date("2026-10-10T15:30:00.000Z") }))

      const result = await getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })

      expect(result.ok && result.value).toMatchObject({
        endsAt: null,
        plan: "free",
        usage: { dailyNewPassages: { limit: PLAN_LIMITS.dailyNewPassages, used: 0 } },
      })
    })

    it("データベースエラー時に例外が伝播する", async () => {
      const repo = setup()
      repo.userSubscriptionRepository.findByUserId.mockRejectedValue(new Error("Database connection failed"))

      await expect(getUserPlan(USER.id, repo, { now: FIXED_NOW, promoProUntil: null })).rejects.toThrow()
    })
  })
})
