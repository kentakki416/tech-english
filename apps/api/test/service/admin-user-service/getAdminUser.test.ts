import type { UserPlanChange } from "@repo/domain"

import { getAdminUser } from "../../../src/service/admin-user-service"
import { buildUserSubscription } from "../plan-service/fixtures"

import { createMockAdminUserRepo, FIXED_NOW, USER } from "./fixtures"

const DEPS = { now: FIXED_NOW, promoProUntil: null }

describe("getAdminUser", () => {
  describe("正常系", () => {
    it("基本の情報に、ログイン方法・最後に学習した日・マイページと同じ学習のまとめ・単語帳の数を足す", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)
      repo.authAccountRepository.findProvidersByUserId.mockResolvedValue(["github", "google"])
      repo.learningRecordRepository.findStudyDates.mockResolvedValue(["2026-10-01", "2026-10-09"])

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(repo.authAccountRepository.findProvidersByUserId).toHaveBeenCalledWith(USER.id)
      expect(result).toMatchObject({
        ok: true,
        value: {
          stats: { today: "2026-10-11", totals: { attemptCount: 0 } },
          user: { ...USER, lastStudiedDate: "2026-10-09", providers: ["github", "google"] },
          vocabulary: expect.any(Object),
        },
      })
    })

    it("学習していなければ最後に学習した日は null", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { user: { lastStudiedDate: null, providers: [] } } })
    })

    it("購読の行が無ければ Free で、決済の購読は null。プランの変更の履歴は新しい順の 10 件を読んでそのまま返す", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)
      const planChanges: UserPlanChange[] = [{
        id: 3,
        changedAt: new Date("2026-10-05T00:00:00.000Z"),
        endsAt: null,
        fromPlan: "pro",
        reason: "customer.subscription.deleted",
        source: "stripe",
        toPlan: "free",
        userId: USER.id,
        createdAt: new Date("2026-10-05T00:00:00.000Z"),
        updatedAt: new Date("2026-10-05T00:00:00.000Z"),
      }]
      repo.userPlanChangeRepository.findRecentByUserId.mockResolvedValue(planChanges)

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(repo.userPlanChangeRepository.findRecentByUserId).toHaveBeenCalledWith(USER.id, 10)
      expect(result).toMatchObject({
        ok: true,
        value: { plan: { endsAt: null, isPromoOnlyPro: false, plan: "free", subscription: null }, planChanges },
      })
    })

    it("決済の購読があれば、購読で決めたプランと、状態・月額か年額か・期間の終わり・体験の終わり・解約の予約を返す", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "month",
        cancelAtPeriodEnd: true,
        endsAt: new Date("2026-11-01T00:00:00.000Z"),
        source: "stripe",
        status: "active",
        stripeSubscriptionId: "sub_admin",
      }))

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(result).toMatchObject({
        ok: true,
        value: {
          plan: {
            endsAt: new Date("2026-11-01T00:00:00.000Z"),
            isPromoOnlyPro: false,
            plan: "pro",
            subscription: {
              billingInterval: "month",
              cancelAtPeriodEnd: true,
              endsAt: new Date("2026-11-01T00:00:00.000Z"),
              status: "active",
              trialEndsAt: null,
            },
          },
        },
      })
    })

    it("手で付けた Pro は、Pro で決済の購読は null", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription())

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(result).toMatchObject({ ok: true, value: { plan: { endsAt: null, isPromoOnlyPro: false, plan: "pro", subscription: null } } })
    })

    it("全員 Pro の期間だけで Pro なら、その期間の終わりを返し、全員 Pro の期間だけで Pro とする", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(USER)
      const promoProUntil = new Date("2026-10-31T15:00:00.000Z")

      const result = await getAdminUser(USER.id, repo, { now: FIXED_NOW, promoProUntil })

      expect(result).toMatchObject({ ok: true, value: { plan: { endsAt: promoProUntil, isPromoOnlyPro: true, plan: "pro", subscription: null } } })
    })
  })

  describe("異常系", () => {
    it("ユーザーが居なければ 404（マイページの Service の 401 にはしない）", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValue(null)

      const result = await getAdminUser(999, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404 }, ok: false })
      expect(repo.authAccountRepository.findProvidersByUserId).not.toHaveBeenCalled()
    })

    it("確かめた後に退会してマイページの Service が 401 を返しても、404 にする", async () => {
      const repo = createMockAdminUserRepo()
      repo.userRepository.findById.mockResolvedValueOnce(USER).mockResolvedValue(null)

      const result = await getAdminUser(USER.id, repo, DEPS)

      expect(result).toMatchObject({ error: { statusCode: 404 }, ok: false })
    })
  })
})
