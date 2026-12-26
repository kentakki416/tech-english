import { SUBSCRIPTION_RENEWAL_GRACE_DAYS } from "@repo/domain"
import { LoggerFactory } from "@repo/logger"

import type { StripeWebhookEvent } from "../../../src/client/stripe-billing"
import type { StripeWebhookEventRepository, TransactionContext, TransactionRunner, UserPlanChangeRepository } from "../../../src/repository"
import { handleStripeWebhook } from "../../../src/service/billing-service"
import { buildStripeSubscriptionSnapshot, createMockStripeBillingClient } from "../../fixture/stripe-billing"
import {
  buildStripeCustomer,
  buildUserSubscription,
  createMockStripeCustomerRepository,
  createMockUserRepository,
  createMockUserSubscriptionRepository,
  FIXED_NOW,
  USER,
} from "../plan-service/fixtures"

const TX = { fake: "tx" } as unknown as TransactionContext
const INPUT = { payload: Buffer.from("{}"), signature: "t=1,v1=signature" }

const SUBSCRIPTION_EVENT: StripeWebhookEvent = {
  id: "evt_1",
  customerId: "cus_test",
  subscriptionId: "sub_test",
  type: "customer.subscription.created",
}

/**
 * 2026-10-01 から 2026-11-01 の請求の期間（FIXED_NOW を含む）
 */
const PERIOD = { currentPeriodEnd: new Date("2026-11-01T00:00:00.000Z"), currentPeriodStart: new Date("2026-10-01T00:00:00.000Z") }

/**
 * PERIOD を更新する購読が Pro でいられる終わり（請求の期間の終わりに、更新の余裕の日数を足した時刻）
 */
const RENEWING_PRO_ENDS_AT = new Date(PERIOD.currentPeriodEnd.getTime() + SUBSCRIPTION_RENEWAL_GRACE_DAYS * 86_400_000)

/**
 * repo と Stripe の client のモックを作る。既定は、初めて届いたイベントで、顧客 cus_test が USER のもので、Stripe の購読は active
 */
const setup = () => {
  const stripeWebhookEventRepository = {
    exists: vi.fn<StripeWebhookEventRepository["exists"]>().mockResolvedValue(false),
    record: vi.fn<StripeWebhookEventRepository["record"]>().mockResolvedValue(true),
  }
  const transactionRunner: TransactionRunner = { run: vi.fn(async (fn) => fn(TX)) }
  const repo = {
    stripeCustomerRepository: createMockStripeCustomerRepository(),
    stripeWebhookEventRepository,
    transactionRunner,
    userPlanChangeRepository: {
      create: vi.fn<UserPlanChangeRepository["create"]>(),
      findRecentByUserId: vi.fn<UserPlanChangeRepository["findRecentByUserId"]>(),
    },
    userRepository: createMockUserRepository(),
    userSubscriptionRepository: createMockUserSubscriptionRepository(),
  }
  repo.stripeCustomerRepository.findByStripeCustomerId.mockResolvedValue(buildStripeCustomer())
  const stripeBillingClient = createMockStripeBillingClient()
  stripeBillingClient.parseWebhookEvent.mockReturnValue(SUBSCRIPTION_EVENT)
  stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(PERIOD))
  return { deps: { getNow: () => FIXED_NOW, stripeBillingClient }, repo, stripeBillingClient }
}

describe("handleStripeWebhook", () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("初めての購読なら、Stripe の今の状態で行を作り、free → pro の履歴を 1 行足す", async () => {
      const { deps, repo, stripeBillingClient } = setup()

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(stripeBillingClient.parseWebhookEvent).toHaveBeenCalledWith(INPUT.payload, INPUT.signature)
      expect(repo.transactionRunner.run).toHaveBeenCalledWith(expect.any(Function), { lockTimeoutMs: 5_000 })
      expect(repo.stripeWebhookEventRepository.record).toHaveBeenCalledWith({ eventId: "evt_1", eventType: "customer.subscription.created" }, FIXED_NOW, TX)
      expect(repo.userRepository.lockUser).toHaveBeenCalledWith(USER.id, TX)
      expect(stripeBillingClient.retrieveSubscription).toHaveBeenCalledWith("sub_test")
      expect(repo.userSubscriptionRepository.upsert).toHaveBeenCalledWith({
        billingInterval: "month",
        cancelAtPeriodEnd: false,
        endsAt: PERIOD.currentPeriodEnd,
        note: null,
        plan: "pro",
        source: "stripe",
        startsAt: PERIOD.currentPeriodStart,
        status: "active",
        stripeSubscriptionId: "sub_test",
        trialEndsAt: null,
        userId: USER.id,
      }, TX)
      expect(repo.userPlanChangeRepository.create).toHaveBeenCalledWith({
        changedAt: FIXED_NOW,
        endsAt: RENEWING_PRO_ENDS_AT,
        fromPlan: "free",
        reason: "customer.subscription.created",
        source: "stripe",
        toPlan: "pro",
        userId: USER.id,
      }, TX)
      expect(repo.stripeCustomerRepository.markTrialUsed).not.toHaveBeenCalled()
    })

    it("体験のある購読なら、体験を使ったことを覚える", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({
        ...PERIOD,
        status: "trialing",
        trialEnd: PERIOD.currentPeriodEnd,
        trialStart: PERIOD.currentPeriodStart,
      }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.stripeCustomerRepository.markTrialUsed).toHaveBeenCalledWith(USER.id, FIXED_NOW, TX)
      expect(repo.userSubscriptionRepository.upsert).toHaveBeenCalledWith(expect.objectContaining({ status: "trialing", trialEndsAt: PERIOD.currentPeriodEnd }), TX)
    })

    it("プランも期限も変わらない（支払いの期間の単位の書き戻しだけ）なら、行は書き換えるが履歴は足さない", async () => {
      const { deps, repo } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: null,
        endsAt: PERIOD.currentPeriodEnd,
        source: "stripe",
        startsAt: PERIOD.currentPeriodStart,
        stripeSubscriptionId: "sub_test",
      }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.userSubscriptionRepository.upsert).toHaveBeenCalledWith(expect.objectContaining({ billingInterval: "month" }), TX)
      expect(repo.userPlanChangeRepository.create).not.toHaveBeenCalled()
    })

    it("解約を予約したら、更新の余裕が無くなり Pro の終わりが請求の期間の終わりに縮むので、履歴を足す", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "month",
        endsAt: PERIOD.currentPeriodEnd,
        source: "stripe",
        startsAt: PERIOD.currentPeriodStart,
        stripeSubscriptionId: "sub_test",
      }))
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...PERIOD, cancelAtPeriodEnd: true }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.userSubscriptionRepository.upsert).toHaveBeenCalledWith(expect.objectContaining({ cancelAtPeriodEnd: true }), TX)
      expect(repo.userPlanChangeRepository.create).toHaveBeenCalledWith(expect.objectContaining({ endsAt: PERIOD.currentPeriodEnd, fromPlan: "pro", toPlan: "pro" }), TX)
    })

    it("購読が終わったら、pro → free の履歴を足す（期限なし）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        endsAt: PERIOD.currentPeriodEnd,
        source: "stripe",
        startsAt: PERIOD.currentPeriodStart,
        stripeSubscriptionId: "sub_test",
      }))
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...PERIOD, status: "canceled" }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.userPlanChangeRepository.create).toHaveBeenCalledWith(expect.objectContaining({ endsAt: null, fromPlan: "pro", toPlan: "free" }), TX)
    })

    it("購読を書き換えないイベントの種類は、何もせず成功にする", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.parseWebhookEvent.mockReturnValue({ id: "evt_other", customerId: null, subscriptionId: null, type: "charge.succeeded" })

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it("処理済みのイベントは、Stripe から読まずに成功にする", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeWebhookEventRepository.exists.mockResolvedValue(true)

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
      expect(stripeBillingClient.retrieveSubscription).not.toHaveBeenCalled()
    })

    it("同時に届いた同じイベントの後の方（覚えられなかった）は、書き換えない", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeWebhookEventRepository.record.mockResolvedValue(false)

      await handleStripeWebhook(INPUT, repo, deps)

      expect(stripeBillingClient.retrieveSubscription).not.toHaveBeenCalled()
      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
    })

    it.each([
      ["顧客が無い", (repo: ReturnType<typeof setup>["repo"]) => repo.stripeCustomerRepository.findByStripeCustomerId.mockResolvedValue(null)],
      ["ユーザーを削除した", (repo: ReturnType<typeof setup>["repo"]) => repo.userRepository.lockUser.mockResolvedValue(false)],
    ])("%sイベントは、書き換えずに成功にする（処理済みにはする）。購読が終わっていれば warn を出さない", async (_label, arrange) => {
      const { deps, repo, stripeBillingClient } = setup()
      arrange(repo)
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...PERIOD, status: "canceled" }))
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(repo.stripeWebhookEventRepository.record).toHaveBeenCalled()
      expect(warn).not.toHaveBeenCalled()
      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
      expect(repo.userPlanChangeRepository.create).not.toHaveBeenCalled()
    })

    it.each(["active", "past_due", "trialing"] as const)("顧客が無いのに購読が %s（支払いが続いている）なら、書き換えずに成功にし、warn を出す", async (status) => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.stripeCustomerRepository.findByStripeCustomerId.mockResolvedValue(null)
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...PERIOD, status }))
      const warn = vi.spyOn(LoggerFactory.getLogger(), "warn")

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ ok: true, value: undefined })
      expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ subscriptionId: "sub_test", subscriptionStatus: status }))
      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
    })

    it("ロックを待つ間に請求の期間が切り替わっても、読み直した後の時刻で判定し、更新を pro → pro の履歴にする", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({
        billingInterval: "month",
        endsAt: PERIOD.currentPeriodEnd,
        source: "stripe",
        startsAt: PERIOD.currentPeriodStart,
        stripeSubscriptionId: "sub_test",
      }))
      const nextPeriod = { currentPeriodEnd: new Date("2026-12-01T00:00:00.000Z"), currentPeriodStart: PERIOD.currentPeriodEnd }
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot(nextPeriod))
      const receivedAt = new Date(PERIOD.currentPeriodEnd.getTime() - 100)
      const syncedAt = new Date(PERIOD.currentPeriodEnd.getTime() + 1_000)
      const getNow = vi.fn<() => Date>().mockReturnValueOnce(receivedAt).mockReturnValue(syncedAt)

      await handleStripeWebhook(INPUT, repo, { ...deps, getNow })

      expect(repo.stripeWebhookEventRepository.record).toHaveBeenCalledWith(expect.anything(), receivedAt, TX)
      expect(repo.userPlanChangeRepository.create).toHaveBeenCalledWith(expect.objectContaining({
        changedAt: syncedAt,
        endsAt: new Date(nextPeriod.currentPeriodEnd.getTime() + SUBSCRIPTION_RENEWAL_GRACE_DAYS * 86_400_000),
        fromPlan: "pro",
        toPlan: "pro",
      }), TX)
    })

    it("今の行と別の、終わった体験の購読の知らせでも、行は書き換えずに体験を使ったことは覚える", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ source: "stripe", stripeSubscriptionId: "sub_new" }))
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({
        ...PERIOD,
        id: "sub_old",
        status: "canceled",
        trialStart: PERIOD.currentPeriodStart,
      }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.stripeCustomerRepository.markTrialUsed).toHaveBeenCalledWith(USER.id, FIXED_NOW, TX)
      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
    })

    it("今の行と別の、終わった購読の知らせなら書き換えない", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      repo.userSubscriptionRepository.findByUserId.mockResolvedValue(buildUserSubscription({ source: "stripe", stripeSubscriptionId: "sub_new" }))
      stripeBillingClient.retrieveSubscription.mockResolvedValue(buildStripeSubscriptionSnapshot({ ...PERIOD, id: "sub_old", status: "canceled" }))

      await handleStripeWebhook(INPUT, repo, deps)

      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
      expect(repo.userPlanChangeRepository.create).not.toHaveBeenCalled()
    })
  })

  describe("異常系", () => {
    it("署名が無い・違う（client が null を返す）なら 400 で、何も読まない", async () => {
      const { deps, repo } = setup()
      deps.stripeBillingClient.parseWebhookEvent.mockReturnValue(null)

      const result = await handleStripeWebhook(INPUT, repo, deps)

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 400, type: "BAD_REQUEST" }), ok: false })
      expect(repo.stripeWebhookEventRepository.exists).not.toHaveBeenCalled()
      expect(repo.transactionRunner.run).not.toHaveBeenCalled()
    })

    it("決済をつないでいなければ 503", async () => {
      const { deps, repo } = setup()

      const result = await handleStripeWebhook(INPUT, repo, { ...deps, stripeBillingClient: null })

      expect(result).toEqual({ error: expect.objectContaining({ statusCode: 503 }), ok: false })
    })

    it("Stripe から読めなければ例外が伝播する（トランザクションごと巻き戻り、Stripe の再送で処理し直す）", async () => {
      const { deps, repo, stripeBillingClient } = setup()
      stripeBillingClient.retrieveSubscription.mockRejectedValue(new Error("Stripe is unavailable"))

      await expect(handleStripeWebhook(INPUT, repo, deps)).rejects.toThrow()
      expect(repo.userSubscriptionRepository.upsert).not.toHaveBeenCalled()
    })
  })
})
