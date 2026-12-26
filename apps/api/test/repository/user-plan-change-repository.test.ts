import { eq, userPlanChanges, users } from "@repo/db"

import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { DrizzleUserPlanChangeRepository } from "../../src/repository/drizzle/user-plan-change-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const userPlanChangeRepository = new DrizzleUserPlanChangeRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const CHANGE = {
  changedAt: new Date("2026-12-01T00:00:00.000Z"),
  endsAt: new Date("2027-01-01T00:00:00.000Z"),
  fromPlan: "free" as const,
  reason: "customer.subscription.created",
  source: "stripe" as const,
  toPlan: "pro" as const,
}

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("UserPlanChangeRepository", () => {
  describe("create", () => {
    describe("正常系", () => {
      it("履歴に 1 行足す", async () => {
        const user = await insertAttemptUser()

        await transactionRunner.run(async (tx) => userPlanChangeRepository.create({ ...CHANGE, userId: user.id }, tx))

        const rows = await testDb.select().from(userPlanChanges).where(eq(userPlanChanges.userId, user.id))
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({ ...CHANGE, userId: user.id })
      })

      it("ユーザーを削除しても、履歴の行は残る", async () => {
        const user = await insertAttemptUser()
        await transactionRunner.run(async (tx) => userPlanChangeRepository.create({ ...CHANGE, userId: user.id }, tx))

        await testDb.delete(users).where(eq(users.id, user.id))

        expect(await testDb.$count(userPlanChanges, eq(userPlanChanges.userId, user.id))).toBe(1)
      })
    })
  })

  describe("findRecentByUserId", () => {
    describe("正常系", () => {
      it("そのユーザーの履歴だけを、変えた時刻の新しい順に limit 件まで返す。同じ時刻なら後に足した行を先にする", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const [oldest, sameTimeFirst, sameTimeSecond, newest] = await testDb.insert(userPlanChanges).values([
          { ...CHANGE, changedAt: new Date("2026-11-01T00:00:00.000Z"), userId: user.id },
          { ...CHANGE, changedAt: new Date("2026-11-15T00:00:00.000Z"), userId: user.id },
          { ...CHANGE, changedAt: new Date("2026-11-15T00:00:00.000Z"), userId: user.id },
          { ...CHANGE, changedAt: new Date("2026-12-01T00:00:00.000Z"), userId: user.id },
        ]).returning()
        await testDb.insert(userPlanChanges).values({ ...CHANGE, changedAt: new Date("2026-12-10T00:00:00.000Z"), userId: otherUser.id })

        const recent = await userPlanChangeRepository.findRecentByUserId(user.id, 3)

        expect(recent.map((change) => change.id)).toEqual([newest.id, sameTimeSecond.id, sameTimeFirst.id])
        expect(recent[0]).toEqual({ ...CHANGE, id: newest.id, changedAt: newest.changedAt, userId: user.id, createdAt: expect.any(Date), updatedAt: expect.any(Date) })
        expect(recent.map((change) => change.id)).not.toContain(oldest.id)
      })

      it("履歴が無ければ空の配列", async () => {
        const user = await insertAttemptUser()

        expect(await userPlanChangeRepository.findRecentByUserId(user.id, 10)).toEqual([])
      })
    })
  })
})
