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
})
