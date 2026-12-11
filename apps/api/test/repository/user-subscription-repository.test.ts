import { eq, userSubscriptions } from "@repo/db"

import { DrizzleUserSubscriptionRepository } from "../../src/repository/drizzle/user-subscription-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)

const STARTS_AT = new Date("2026-12-01T00:00:00.000Z")

/**
 * Postgres のエラーコード（SQLSTATE）
 */
const CHECK_VIOLATION = "23514"
const UNIQUE_VIOLATION = "23505"

/**
 * 指定した制約で失敗したことを表す matcher。Drizzle は pg のエラーを DrizzleQueryError の cause に入れる。
 * 文言ではなく SQLSTATE と制約名で判定する（別の理由で失敗したのを見逃さないため）
 */
const buildViolationMatcher = (code: string, constraint: string) => ({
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

        expect(subscription).toEqual({
          id: expect.any(Number),
          endsAt: new Date("2027-01-31T00:00:00.000Z"),
          note: "テスター",
          plan: "pro",
          source: "manual",
          startsAt: STARTS_AT,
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

  describe("制約", () => {
    describe("異常系", () => {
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
