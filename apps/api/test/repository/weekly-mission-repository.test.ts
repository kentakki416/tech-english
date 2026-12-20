import { eq, users, weeklyMissions } from "@repo/db"

import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { DrizzleWeeklyMissionRepository } from "../../src/repository/drizzle/weekly-mission-repository"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const weeklyMissionRepository = new DrizzleWeeklyMissionRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

const WEEK_START = "2026-10-05"

const TARGETS = { grammar: 2, reading: 2, vocabulary: 20 }

const COMPLETED_AT = new Date("2026-10-07T03:00:00.000Z")

/**
 * ユーザーの週のミッションの行を、DB から直接読んで返す
 */
const selectMissions = async (userId: number) => testDb.select().from(weeklyMissions).where(eq(weeklyMissions.userId, userId))

/**
 * ユーザーの今週（WEEK_START）の週のミッションの行を、課題の数 TARGETS でトランザクションの中で作って返す
 */
const insertMission = async (userId: number) =>
  transactionRunner.run(async (tx) => weeklyMissionRepository.insertIfAbsent({ targets: TARGETS, userId, weekStart: WEEK_START }, tx))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("WeeklyMissionRepository", () => {
  describe("insertIfAbsent・findByWeek", () => {
    describe("正常系", () => {
      it("未達成の行を作って返し、findByWeek はその週の行を返す", async () => {
        const user = await insertAttemptUser()

        const mission = await insertMission(user.id)

        expect(mission).toEqual({
          id: expect.any(Number),
          completedActivityKey: null,
          completedAt: null,
          rescueEarned: false,
          targets: TARGETS,
          userId: user.id,
          weekStart: WEEK_START,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        })
        expect(await weeklyMissionRepository.findByWeek(user.id, WEEK_START)).toEqual(mission)
      })
    })

    describe("異常系", () => {
      it("同じユーザーの同じ週の 2 回目は作らず、先の行（先の課題の数）を返す", async () => {
        const user = await insertAttemptUser()
        const first = await insertMission(user.id)

        const second = await transactionRunner.run(async (tx) =>
          weeklyMissionRepository.insertIfAbsent({ targets: { grammar: 4, reading: 4, vocabulary: 40 }, userId: user.id, weekStart: WEEK_START }, tx))

        expect(second).toEqual(first)
        expect(await selectMissions(user.id)).toHaveLength(1)
      })

      it("ほかの週・ほかのユーザーの行は findByWeek で返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertMission(other.id)
        await transactionRunner.run(async (tx) =>
          weeklyMissionRepository.insertIfAbsent({ targets: TARGETS, userId: user.id, weekStart: "2026-09-28" }, tx))

        expect(await weeklyMissionRepository.findByWeek(user.id, WEEK_START)).toBeNull()
      })

      it("課題の数が範囲の外（読解 0）だと throw する（CHECK）", async () => {
        const user = await insertAttemptUser()

        await expect(transactionRunner.run(async (tx) =>
          weeklyMissionRepository.insertIfAbsent({ targets: { ...TARGETS, reading: 0 }, userId: user.id, weekStart: WEEK_START }, tx))).rejects.toThrow()
        expect(await selectMissions(user.id)).toEqual([])
      })
    })
  })

  describe("markCompleted", () => {
    describe("正常系", () => {
      it("未達成の行に、達成した活動のキー・時刻と救済が増えたかを書く", async () => {
        const user = await insertAttemptUser()
        const mission = await insertMission(user.id)

        await transactionRunner.run(async (tx) => weeklyMissionRepository.markCompleted(
          mission.id,
          { completedActivityKey: "reading_submission:301", completedAt: COMPLETED_AT, rescueEarned: true },
          tx,
        ))

        expect(await weeklyMissionRepository.findByWeek(user.id, WEEK_START)).toMatchObject({
          completedActivityKey: "reading_submission:301",
          completedAt: COMPLETED_AT,
          rescueEarned: true,
        })
      })
    })

    describe("異常系", () => {
      it("達成済みの行は上書きしない", async () => {
        const user = await insertAttemptUser()
        const mission = await insertMission(user.id)
        await transactionRunner.run(async (tx) => weeklyMissionRepository.markCompleted(
          mission.id,
          { completedActivityKey: "reading_submission:301", completedAt: COMPLETED_AT, rescueEarned: true },
          tx,
        ))

        await transactionRunner.run(async (tx) => weeklyMissionRepository.markCompleted(
          mission.id,
          { completedActivityKey: "vocabulary_review:x", completedAt: new Date("2026-10-08T03:00:00.000Z"), rescueEarned: false },
          tx,
        ))

        expect(await weeklyMissionRepository.findByWeek(user.id, WEEK_START)).toMatchObject({
          completedActivityKey: "reading_submission:301",
          completedAt: COMPLETED_AT,
          rescueEarned: true,
        })
      })

      it("達成の時刻だけを入れて活動のキーが無い行は throw する（CHECK）", async () => {
        const user = await insertAttemptUser()

        await expect(testDb.insert(weeklyMissions).values({
          completedAt: COMPLETED_AT,
          grammarTarget: 2,
          readingTarget: 2,
          userId: user.id,
          vocabularyTarget: 20,
          weekStart: WEEK_START,
        })).rejects.toThrow()
      })

      it("ユーザーを消すと、そのユーザーの行も消える（cascade）", async () => {
        const user = await insertAttemptUser()
        await insertMission(user.id)

        await testDb.delete(users).where(eq(users.id, user.id))

        expect(await selectMissions(user.id)).toEqual([])
      })
    })
  })
})
