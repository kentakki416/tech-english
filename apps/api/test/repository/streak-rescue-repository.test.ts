import { asc, eq, streakRescues } from "@repo/db"

import { DrizzleStreakRescueRepository } from "../../src/repository/drizzle/streak-rescue-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertAttemptUser } from "../fixture/passage"

const streakRescueRepository = new DrizzleStreakRescueRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

class RollbackForTest extends Error {}

/**
 * ユーザーの救済の行を、増えた日（と使った日・増えた理由）を指定して 1 行入れて返す。理由を省くと DB の default（streak）になる
 */
const insertRescue = async (userId: number, values: { earnedOn: string; reason?: "streak" | "weekly_mission"; usedOn?: string | null }) => {
  const [row] = await testDb.insert(streakRescues).values({ userId, ...values }).returning()
  return row
}

/**
 * ユーザーの救済の行を、DB から直接 id の順に読んで返す
 */
const selectRescues = async (userId: number) =>
  testDb.select().from(streakRescues).where(eq(streakRescues.userId, userId)).orderBy(asc(streakRescues.id))

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("StreakRescueRepository", () => {
  describe("findByUserId", () => {
    describe("正常系", () => {
      it("そのユーザーの行だけを earned_on・id の順に返す", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertRescue(user.id, { earnedOn: "2026-10-14", reason: "weekly_mission" })
        await insertRescue(user.id, { earnedOn: "2026-10-07", usedOn: "2026-10-09" })
        await insertRescue(other.id, { earnedOn: "2026-10-01" })

        const rescues = await streakRescueRepository.findByUserId(user.id)

        expect(rescues).toEqual([
          {
            id: expect.any(Number),
            earnedOn: "2026-10-07",
            reason: "streak",
            usedOn: "2026-10-09",
            userId: user.id,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          },
          {
            id: expect.any(Number),
            earnedOn: "2026-10-14",
            reason: "weekly_mission",
            usedOn: null,
            userId: user.id,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          },
        ])
      })

      it("tx を渡すと、そのトランザクションで入れたまだコミットしていない行が見える", async () => {
        const user = await insertAttemptUser()
        let seen: string[] = []

        await expect(transactionRunner.run(async (tx) => {
          await streakRescueRepository.insertEarned(user.id, "2026-10-14", "streak", tx)
          seen = (await streakRescueRepository.findByUserId(user.id, { tx })).map((rescue) => rescue.earnedOn)
          throw new RollbackForTest()
        })).rejects.toThrow(RollbackForTest)

        expect(seen).toEqual(["2026-10-14"])
        expect(await streakRescueRepository.findByUserId(user.id)).toEqual([])
      })
    })
  })

  describe("insertEarned", () => {
    describe("正常系", () => {
      it.each(["streak", "weekly_mission"] as const)("理由 %s の未使用の行を入れて true を返す", async (reason) => {
        const user = await insertAttemptUser()

        const inserted = await transactionRunner.run(async (tx) => streakRescueRepository.insertEarned(user.id, "2026-10-14", reason, tx))

        expect(inserted).toBe(true)
        expect(await selectRescues(user.id)).toMatchObject([{ earnedOn: "2026-10-14", reason, usedOn: null, userId: user.id }])
      })
    })

    describe("異常系", () => {
      it("同じ日・同じ理由の 2 回目は false で、行は増えない", async () => {
        const user = await insertAttemptUser()
        await insertRescue(user.id, { earnedOn: "2026-10-14" })

        const inserted = await transactionRunner.run(async (tx) => streakRescueRepository.insertEarned(user.id, "2026-10-14", "streak", tx))

        expect(inserted).toBe(false)
        expect(await selectRescues(user.id)).toHaveLength(1)
      })

      it("同じ日に streak の行があると、weekly_mission も false で行は増えない（一意を理由まで含めたものに付け替えるまで）", async () => {
        const user = await insertAttemptUser()
        await insertRescue(user.id, { earnedOn: "2026-10-14", reason: "streak" })

        const inserted = await transactionRunner.run(async (tx) => streakRescueRepository.insertEarned(user.id, "2026-10-14", "weekly_mission", tx))

        expect(inserted).toBe(false)
        expect(await selectRescues(user.id)).toMatchObject([{ reason: "streak" }])
      })
    })
  })

  describe("markUsed", () => {
    describe("正常系", () => {
      it("渡した行の used_on を入れる", async () => {
        const user = await insertAttemptUser()
        const first = await insertRescue(user.id, { earnedOn: "2026-10-01" })
        const second = await insertRescue(user.id, { earnedOn: "2026-10-07" })

        await transactionRunner.run(async (tx) =>
          streakRescueRepository.markUsed([{ id: first.id, usedOn: "2026-10-12" }, { id: second.id, usedOn: "2026-10-13" }], tx))

        expect(await selectRescues(user.id)).toMatchObject([
          { id: first.id, usedOn: "2026-10-12" },
          { id: second.id, usedOn: "2026-10-13" },
        ])
      })
    })

    describe("異常系", () => {
      it("使用済みの行は変えない", async () => {
        const user = await insertAttemptUser()
        const used = await insertRescue(user.id, { earnedOn: "2026-10-01", usedOn: "2026-10-05" })

        await transactionRunner.run(async (tx) => streakRescueRepository.markUsed([{ id: used.id, usedOn: "2026-10-12" }], tx))

        expect(await selectRescues(user.id)).toMatchObject([{ id: used.id, usedOn: "2026-10-05" }])
      })

      it("同じユーザーの同じ日に 2 つ使おうとすると throw する（一意の索引）", async () => {
        const user = await insertAttemptUser()
        await insertRescue(user.id, { earnedOn: "2026-10-01", usedOn: "2026-10-12" })
        const unused = await insertRescue(user.id, { earnedOn: "2026-10-07" })

        await expect(transactionRunner.run(async (tx) =>
          streakRescueRepository.markUsed([{ id: unused.id, usedOn: "2026-10-12" }], tx))).rejects.toThrow()
        expect(await selectRescues(user.id)).toMatchObject([{ usedOn: "2026-10-12" }, { id: unused.id, usedOn: null }])
      })

      it("増えた日かそれより前の日に使おうとすると throw する（CHECK）", async () => {
        const user = await insertAttemptUser()
        const rescue = await insertRescue(user.id, { earnedOn: "2026-10-07" })

        await expect(transactionRunner.run(async (tx) =>
          streakRescueRepository.markUsed([{ id: rescue.id, usedOn: "2026-10-07" }], tx))).rejects.toThrow()
        expect(await selectRescues(user.id)).toMatchObject([{ id: rescue.id, usedOn: null }])
      })
    })
  })
})
