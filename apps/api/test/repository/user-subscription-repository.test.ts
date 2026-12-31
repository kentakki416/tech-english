import { eq, userSubscriptions } from "@repo/db"

import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { DrizzleUserSubscriptionRepository } from "../../src/repository/drizzle/user-subscription-repository"
import type { UpsertUserSubscriptionInput } from "../../src/repository/user-subscription-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const STARTS_AT = new Date("2026-12-01T00:00:00.000Z")

/**
 * Postgres のエラーコード（SQLSTATE）
 */
const CHECK_VIOLATION = "23514"
const UNIQUE_VIOLATION = "23505"

/**
 * pg のエラーの SQLSTATE（code）と制約名（constraint）が一致する失敗に当たる matcher を作る
 */
const buildViolationMatcher = (code: string, constraint: string) => ({
  // Drizzle は pg のエラーを DrizzleQueryError の cause に入れる。message ではなく SQLSTATE と制約名で見て、別の理由の失敗を見逃さない
  cause: expect.objectContaining({ code, constraint }),
})

/**
 * ユーザーのプランの行の数を返す
 */
const countSubscriptions = async (userId: number) => testDb.$count(userSubscriptions, eq(userSubscriptions.userId, userId))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("UserSubscriptionRepository", () => {
  describe("findByUserId", () => {
    describe("正常系", () => {
      it("そのユーザーの行を返す（ほかのユーザーの行は返さない）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values([
          { endsAt: new Date("2027-01-31T00:00:00.000Z"), note: "テスター", plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id },
          { plan: "pro", source: "manual", startsAt: STARTS_AT, userId: other.id },
        ])

        const subscription = await userSubscriptionRepository.findByUserId(user.id)

        // Stripe の項目を入れずに作った行（決済をつなぐ前からある行と同じ）は、active・解約の予約なし・Stripe の購読なし・支払いの期間の単位なしになる
        expect(subscription).toEqual({
          id: expect.any(Number),
          billingInterval: null,
          cancelAtPeriodEnd: false,
          endsAt: new Date("2027-01-31T00:00:00.000Z"),
          note: "テスター",
          plan: "pro",
          source: "manual",
          startsAt: STARTS_AT,
          status: "active",
          stripeSubscriptionId: null,
          trialEndsAt: null,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })

      it("期限なしの行は endsAt が null", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })

        expect(await userSubscriptionRepository.findByUserId(user.id)).toMatchObject({ endsAt: null, note: null })
      })
    })

    describe("異常系", () => {
      it("そのユーザーの行が無ければ、ほかのユーザーの行があっても null", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: other.id })

        expect(await userSubscriptionRepository.findByUserId(user.id)).toBeNull()
      })
    })
  })

  describe("upsert", () => {
    /**
     * ユーザーの Stripe の購読（trialing）の行の値を作る
     */
    const buildStripeInput = (userId: number, overrides: Partial<UpsertUserSubscriptionInput> = {}): UpsertUserSubscriptionInput => ({
      billingInterval: "year",
      cancelAtPeriodEnd: false,
      endsAt: new Date("2026-12-08T00:00:00.000Z"),
      note: null,
      plan: "pro",
      source: "stripe",
      startsAt: STARTS_AT,
      status: "trialing",
      stripeSubscriptionId: `sub_${userId}`,
      trialEndsAt: new Date("2026-12-08T00:00:00.000Z"),
      userId,
      ...overrides,
    })

    describe("正常系", () => {
      it("行が無ければ作る", async () => {
        const user = await insertAttemptUser()

        await transactionRunner.run(async (tx) => userSubscriptionRepository.upsert(buildStripeInput(user.id), tx))

        expect(await userSubscriptionRepository.findByUserId(user.id)).toMatchObject(buildStripeInput(user.id))
      })

      it("行があれば、手で付けた行でも渡した値で上書きする（1 ユーザー 1 行のまま）", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ note: "テスター", plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })
        const next = buildStripeInput(user.id, { cancelAtPeriodEnd: true, status: "active", trialEndsAt: null })

        await transactionRunner.run(async (tx) => userSubscriptionRepository.upsert(next, tx))

        expect(await userSubscriptionRepository.findByUserId(user.id)).toMatchObject(next)
        expect(await countSubscriptions(user.id)).toBe(1)
      })
    })

    describe("異常系", () => {
      it("トランザクションを巻き戻すと書かない", async () => {
        const user = await insertAttemptUser()

        await expect(transactionRunner.run(async (tx) => {
          await userSubscriptionRepository.upsert(buildStripeInput(user.id), tx)
          throw new Error("rollback")
        })).rejects.toThrow()

        expect(await countSubscriptions(user.id)).toBe(0)
      })
    })
  })

  describe("制約", () => {
    describe("異常系", () => {
      it("知らない status の行は CHECK で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(
          testDb.insert(userSubscriptions).values({ plan: "pro", source: "stripe", startsAt: STARTS_AT, status: "expired" as never, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(CHECK_VIOLATION, "user_subscriptions_status_check"))
        expect(await countSubscriptions(user.id)).toBe(0)
      })

      it("月額・年額でない支払いの期間の単位の行は CHECK で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(
          testDb.insert(userSubscriptions).values({ billingInterval: "week" as never, plan: "pro", source: "stripe", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(CHECK_VIOLATION, "user_subscriptions_billing_interval_check"))
        expect(await countSubscriptions(user.id)).toBe(0)
      })

      it("同じ Stripe の購読を 2 人の行に入れられない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "stripe", startsAt: STARTS_AT, stripeSubscriptionId: "sub_same", userId: user.id })

        await expect(
          testDb.insert(userSubscriptions).values({ plan: "pro", source: "stripe", startsAt: STARTS_AT, stripeSubscriptionId: "sub_same", userId: other.id }),
        ).rejects.toMatchObject(buildViolationMatcher(UNIQUE_VIOLATION, "user_subscriptions_stripe_subscription_id_key"))
        expect(await countSubscriptions(other.id)).toBe(0)
      })

      it("期限が始まりと同じ時刻の行は CHECK で入らない", async () => {
        const user = await insertAttemptUser()

        await expect(
          testDb.insert(userSubscriptions).values({ endsAt: STARTS_AT, plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(CHECK_VIOLATION, "user_subscriptions_period_check"))
        expect(await countSubscriptions(user.id)).toBe(0)
      })

      it("同じユーザーの 2 行目は一意の索引で入らない", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })

        await expect(
          testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toMatchObject(buildViolationMatcher(UNIQUE_VIOLATION, "user_subscriptions_user_id_key"))
        expect(await countSubscriptions(user.id)).toBe(1)
      })
    })
  })
})
