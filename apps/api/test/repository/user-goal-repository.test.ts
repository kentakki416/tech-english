import { eq, userGoals } from "@repo/db"
import { STUDY_WEEKDAYS, type StudySchedule } from "@repo/domain"

import type { UpsertUserGoalInput } from "../../src/repository"
import { DrizzleUserGoalRepository } from "../../src/repository/drizzle/user-goal-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertUserGoal } from "../fixture/learning-record"
import { insertAttemptUser } from "../fixture/passage"

const userGoalRepository = new DrizzleUserGoalRepository(testDb)

const EVERY_DAY = [...STUDY_WEEKDAYS]

const GOAL_INPUT: UpsertUserGoalInput = {
  goalText: "英語の公式ドキュメントを辞書なしで読めるようになる",
  studySchedule: { dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] },
  targetDate: "2027-03-31",
}

/**
 * ユーザーの目標の行を、DB から直接読んで返す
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

describe("UserGoalRepository", () => {
  describe("findByUserId", () => {
    describe("正常系", () => {
      it("そのユーザーの目標を返す（target_date は YYYY-MM-DD の文字列、予定は曜日と分数をまとめる）", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const row = await insertUserGoal(user.id, {
          dailyMinutes: 15,
          goalText: "辞書なしで読む",
          studyScheduleUpdatedAt: new Date("2026-11-02T03:00:00.000Z"),
          studyWeekdays: ["tue", "sat"],
          targetDate: "2027-03-31",
          weeklyMetric: "minutes",
          weeklyTarget: 30,
        })
        await insertUserGoal(otherUser.id, { goalText: "他のユーザーの目標" })

        expect(await userGoalRepository.findByUserId(user.id)).toEqual({
          id: row.id,
          goalText: "辞書なしで読む",
          studySchedule: { dailyMinutes: 15, weekdays: ["tue", "sat"] },
          studyScheduleUpdatedAt: new Date("2026-11-02T03:00:00.000Z"),
          targetDate: "2027-03-31",
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })

      it("すべての項目が空の目標も返す（予定は null）", async () => {
        const user = await insertAttemptUser()
        const row = await insertUserGoal(user.id, {
          dailyMinutes: null,
          goalText: null,
          studyWeekdays: null,
          targetDate: null,
          weeklyMetric: null,
          weeklyTarget: null,
        })

        expect(await userGoalRepository.findByUserId(user.id)).toEqual({
          id: row.id,
          goalText: null,
          studySchedule: null,
          studyScheduleUpdatedAt: expect.any(Date),
          targetDate: null,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
      })

      it.each([
        ["学習時間（60 分）", { weeklyMetric: "minutes", weeklyTarget: 60 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
        ["問題数", { weeklyMetric: "passages", weeklyTarget: 5 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
        ["空", { weeklyMetric: null, weeklyTarget: null }, null],
      ] as const)("週の目標の列が予定（月・水・金に 30 分 = 90 分）と食い違い、%s なら、週の目標を予定に直して返す", async (_label, weeklyGoalColumns, studySchedule) => {
        const user = await insertAttemptUser()
        await insertUserGoal(user.id, { dailyMinutes: 30, studyWeekdays: ["mon", "wed", "fri"], ...weeklyGoalColumns })

        expect((await userGoalRepository.findByUserId(user.id))?.studySchedule).toEqual(studySchedule)
      })

      it("primary から読んでも同じ目標を返す", async () => {
        const user = await insertAttemptUser()
        await insertUserGoal(user.id)

        expect(await userGoalRepository.findByUserId(user.id, { fromPrimary: true })).toEqual(await userGoalRepository.findByUserId(user.id))
      })
    })

    describe("異常系", () => {
      it("目標が未設定なら null", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        await insertUserGoal(otherUser.id)

        expect(await userGoalRepository.findByUserId(user.id)).toBeNull()
      })
    })
  })

  describe("upsertByUserId", () => {
    describe("正常系", () => {
      it("行が無ければ作成し、findByUserId で同じ値が取れる。予定を最後に変えた日時は保存した日時にし、予定から出した週の目標を週の目標の列にも書く", async () => {
        const user = await insertAttemptUser()

        const saved = await userGoalRepository.upsertByUserId(user.id, GOAL_INPUT)

        expect(saved).toEqual({
          id: expect.any(Number),
          ...GOAL_INPUT,
          studyScheduleUpdatedAt: saved.updatedAt,
          userId: user.id,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
        expect(await userGoalRepository.findByUserId(user.id)).toEqual(saved)
        const rows = await selectGoalRows(user.id)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({
          id: saved.id,
          dailyMinutes: 30,
          goalText: GOAL_INPUT.goalText,
          studyWeekdays: ["mon", "wed", "fri"],
          targetDate: "2027-03-31",
          userId: user.id,
          weeklyMetric: "minutes",
          weeklyTarget: 90,
        })
      })

      it("2 回目は同じ行を上書きし、行は 1 つのまま。null を渡した項目は null になり、予定の null は曜日と分数を両方 NULL にする", async () => {
        const user = await insertAttemptUser()
        const first = await userGoalRepository.upsertByUserId(user.id, GOAL_INPUT)

        const second = await userGoalRepository.upsertByUserId(user.id, { goalText: null, studySchedule: null, targetDate: null })

        expect(second).toEqual({
          id: first.id,
          goalText: null,
          studySchedule: null,
          studyScheduleUpdatedAt: second.updatedAt,
          targetDate: null,
          userId: user.id,
          createdAt: first.createdAt,
          updatedAt: expect.any(Date),
        })
        expect(second.updatedAt.getTime()).toBeGreaterThanOrEqual(first.updatedAt.getTime())
        const rows = await selectGoalRows(user.id)
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({
          id: first.id,
          dailyMinutes: null,
          goalText: null,
          studyWeekdays: null,
          targetDate: null,
          weeklyMetric: null,
          weeklyTarget: null,
        })
      })

      it("予定が同じなら、目標の文と目標日を変えても、予定を最後に変えた日時は変えない", async () => {
        const user = await insertAttemptUser()
        const scheduleUpdatedAt = new Date("2026-11-02T03:00:00.000Z")
        await insertUserGoal(user.id, { studyScheduleUpdatedAt: scheduleUpdatedAt })

        const saved = await userGoalRepository.upsertByUserId(user.id, { ...GOAL_INPUT, goalText: "辞書なしで読む", targetDate: null })

        expect(saved).toMatchObject({ goalText: "辞書なしで読む", studyScheduleUpdatedAt: scheduleUpdatedAt, targetDate: null })
        expect(saved.updatedAt.getTime()).toBeGreaterThan(scheduleUpdatedAt.getTime())
        expect(await userGoalRepository.findByUserId(user.id)).toEqual(saved)
      })

      it.each<[string, StudySchedule | null]>([
        ["曜日を変える", { dailyMinutes: 30, weekdays: ["mon", "wed"] }],
        ["1 日の分数を変える", { dailyMinutes: 15, weekdays: ["mon", "wed", "fri"] }],
        ["予定を消す", null],
      ])("%s と、予定を最後に変えた日時を保存した日時にする", async (_label, studySchedule) => {
        const user = await insertAttemptUser()
        await insertUserGoal(user.id, { studyScheduleUpdatedAt: new Date("2026-11-02T03:00:00.000Z") })

        const saved = await userGoalRepository.upsertByUserId(user.id, { ...GOAL_INPUT, studySchedule })

        expect(saved.studyScheduleUpdatedAt).toEqual(saved.updatedAt)
        expect(await userGoalRepository.findByUserId(user.id)).toEqual(saved)
      })

      it("他のユーザーの目標は変えない", async () => {
        const user = await insertAttemptUser()
        const otherUser = await insertAttemptUser()
        const others = await insertUserGoal(otherUser.id, { goalText: "他のユーザーの目標" })

        await userGoalRepository.upsertByUserId(user.id, GOAL_INPUT)

        expect(await selectGoalRows(otherUser.id)).toEqual([others])
      })
    })

    describe("異常系", () => {
      it("予定の曜日が空だと CHECK 違反で throw し、行を作らない", async () => {
        const user = await insertAttemptUser()

        await expect(
          userGoalRepository.upsertByUserId(user.id, { ...GOAL_INPUT, studySchedule: { dailyMinutes: 30, weekdays: [] } }),
        ).rejects.toThrow()
        expect(await selectGoalRows(user.id)).toHaveLength(0)
      })

      it("存在しない userId は外部キー違反で throw する", async () => {
        await expect(userGoalRepository.upsertByUserId(999_999, GOAL_INPUT)).rejects.toThrow()
        expect(await testDb.$count(userGoals)).toBe(0)
      })
    })
  })
})
