import { eq, userGoals } from "@repo/db"

import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

/**
 * user_goals の予定の制約を実 DB で確かめる
 */

/**
 * Postgres のエラーコード（SQLSTATE）
 */
const CHECK_VIOLATION = "23514"

/**
 * 指定した制約で失敗したことを表す matcher。Drizzle は pg のエラーを DrizzleQueryError の cause に入れる。
 * 文言ではなく SQLSTATE と制約名で判定する（別の理由で失敗したのを見逃さないため）
 */
const buildViolationMatcher = (constraint: string) => ({
  cause: expect.objectContaining({ code: CHECK_VIOLATION, constraint }),
})

/**
 * ユーザーの目標の行（`user_goals` テーブル）を読む
 */
const selectGoalRows = async (userId: number) => testDb.select().from(userGoals).where(eq(userGoals.userId, userId))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("user_goals の予定", () => {
  describe("正常系", () => {
    it.each([
      ["曜日 1 つと 5 分", { dailyMinutes: 5, studyWeekdays: ["sun"] }],
      ["7 曜日と 30 分", { dailyMinutes: 30, studyWeekdays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] }],
      ["予定なし（両方 NULL）", { dailyMinutes: null, studyWeekdays: null }],
    ] satisfies [string, Pick<typeof userGoals.$inferInsert, "dailyMinutes" | "studyWeekdays">][])("%s は入る", async (_label, schedule) => {
      const user = await insertAttemptUser()

      await testDb.insert(userGoals).values({ ...schedule, userId: user.id })

      expect(await selectGoalRows(user.id)).toEqual([expect.objectContaining(schedule)])
    })
  })

  describe("異常系", () => {
    it.each([
      ["1 日の分数が選択肢に無い（20 分）", "user_goals_daily_minutes_check", ["mon"], 20],
      ["曜日だけ NULL", "user_goals_study_schedule_pair_check", null, 10],
      ["分数だけ NULL", "user_goals_study_schedule_pair_check", ["mon"], null],
      ["曜日が空の配列", "user_goals_study_weekdays_check", [], 10],
      ["曜日に STUDY_WEEKDAYS に無い値", "user_goals_study_weekdays_check", ["mon", "monday"], 10],
      ["曜日に NULL の要素", "user_goals_study_weekdays_check", ["mon", null], 10],
    ])("%s は %s で入らない", async (_label, constraint, studyWeekdays, dailyMinutes) => {
      const user = await insertAttemptUser()

      await expect(
        /**
         * 型が止める値を DB の制約で止めることを確かめるので、型を外して渡す
         */
        testDb.insert(userGoals).values({ dailyMinutes: dailyMinutes as never, studyWeekdays: studyWeekdays as never, userId: user.id }),
      ).rejects.toMatchObject(buildViolationMatcher(constraint))
      expect(await selectGoalRows(user.id)).toHaveLength(0)
    })
  })
})
