import { userSubscriptions } from "@repo/db"

import { DrizzleUserSubscriptionRepository } from "../../src/repository/drizzle/user-subscription-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userSubscriptionRepository = new DrizzleUserSubscriptionRepository(testDb)

const STARTS_AT = new Date("2026-12-01T00:00:00.000Z")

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
      it("行が無ければ null", async () => {
        const user = await insertAttemptUser()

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
        ).rejects.toThrow()
      })

      it("同じユーザーの 2 行目は一意の索引で入らない", async () => {
        const user = await insertAttemptUser()
        await testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id })

        await expect(
          testDb.insert(userSubscriptions).values({ plan: "pro", source: "manual", startsAt: STARTS_AT, userId: user.id }),
        ).rejects.toThrow()
      })
    })
  })
})
