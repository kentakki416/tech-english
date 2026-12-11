import { eq, userPlanChanges } from "@repo/db"

import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

/**
 * user_plan_changes の制約を実 DB で確かめる
 */

/**
 * Postgres のエラーコード（SQLSTATE）
 */
const CHECK_VIOLATION = "23514"

/**
 * 指定した制約で失敗したことを表す matcher。Drizzle は pg のエラーを DrizzleQueryError の cause に入れる。
 * 文言ではなく SQLSTATE と制約名で判定する（別の理由で失敗したのを見逃さないため）
 */
const buildViolationMatcher = (code: string, constraint: string) => ({
  cause: expect.objectContaining({ code, constraint }),
})

const CHANGED_AT = new Date("2026-12-01T00:00:00.000Z")
const ENDS_AT = new Date("2027-01-31T00:00:00.000Z")

/**
 * ユーザーのプランの変更の記録（user_plan_changes の行）の数を返す
 */
const countPlanChanges = async (userId: number) => testDb.$count(userPlanChanges, eq(userPlanChanges.userId, userId))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("user_plan_changes", () => {
  describe("正常系", () => {
    it("Pro にした行は期限を持てる。Free にした行は期限なし（NULL）で入る", async () => {
      const user = await insertAttemptUser()

      await testDb.insert(userPlanChanges).values([
        { changedAt: CHANGED_AT, endsAt: ENDS_AT, fromPlan: "free", source: "manual", toPlan: "pro", userId: user.id },
        { changedAt: CHANGED_AT, endsAt: null, fromPlan: "pro", source: "manual", toPlan: "free", userId: user.id },
      ])

      expect(await countPlanChanges(user.id)).toBe(2)
    })
  })

  describe("異常系", () => {
    it("Free にした行に期限があれば user_plan_changes_ends_at_check で入らない", async () => {
      const user = await insertAttemptUser()

      await expect(
        testDb.insert(userPlanChanges).values({ changedAt: CHANGED_AT, endsAt: ENDS_AT, fromPlan: "pro", source: "manual", toPlan: "free", userId: user.id }),
      ).rejects.toMatchObject(buildViolationMatcher(CHECK_VIOLATION, "user_plan_changes_ends_at_check"))
      expect(await countPlanChanges(user.id)).toBe(0)
    })
  })
})
