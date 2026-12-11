import { eq, learningPathCompletions } from "@repo/db"

import type { InsertLearningPathCompletionInput } from "../../src/repository"
import { DrizzleLearningPathRepository } from "../../src/repository/drizzle/learning-path-repository"
import { DrizzleTransactionRunner } from "../../src/repository/drizzle/transaction-runner"
import { cleanupTestData, disconnectTestDb, disconnectTestRedis, testDb } from "../controller/setup"
import { insertPathCompletion } from "../fixture/learning-path"
import { insertAttemptUser } from "../fixture/passage"

const learningPathRepository = new DrizzleLearningPathRepository(testDb)
const transactionRunner = new DrizzleTransactionRunner(testDb)

/**
 * ISO 8601 の文字列を Date にする
 */
const parseIsoDate = (iso: string): Date => new Date(iso)

/**
 * トランザクションの中の読み取りを確かめた後に、書いた行を巻き戻すため
 */
class RollbackForTest extends Error {}

/**
 * 学習パスの節のマス（passive-voice.basics）を埋める入力を作る
 */
const buildSectionInput = (userId: number, overrides: Partial<InsertLearningPathCompletionInput> = {}): InsertLearningPathCompletionInput => ({
  completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"),
  grammarActivityId: null,
  tileKey: "passive-voice.basics",
  tileKind: "grammar_section",
  userId,
  ...overrides,
})

/**
 * 学習パスの埋まったマスをトランザクションの中で書き、insertCompletions の結果を返す
 */
const insertInTransaction = async (inputs: InsertLearningPathCompletionInput[]) =>
  transactionRunner.run(async (tx) => learningPathRepository.insertCompletions(inputs, tx))

/**
 * ユーザーの学習パスの埋まったマスの行を、DB から直接 id の順に読んで返す
 */
const selectCompletions = async (userId: number) =>
  testDb.select().from(learningPathCompletions).where(eq(learningPathCompletions.userId, userId)).orderBy(learningPathCompletions.id)

beforeEach(async () => {
  await cleanupTestData()
})

afterAll(async () => {
  await cleanupTestData()
  await disconnectTestDb()
  await disconnectTestRedis()
})

describe("LearningPathRepository", () => {
  describe("insertCompletions", () => {
    describe("正常系", () => {
      it("入れた行を返す（節のマスと章末テストのマス）", async () => {
        const user = await insertAttemptUser()

        const inserted = await insertInTransaction([
          buildSectionInput(user.id),
          buildSectionInput(user.id, { tileKey: "passive-voice.test", tileKind: "grammar_test" }),
        ])

        expect(inserted).toEqual([
          {
            id: expect.any(Number),
            celebratedAt: null,
            completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"),
            grammarActivityId: null,
            tileKey: "passive-voice.basics",
            tileKind: "grammar_section",
            userId: user.id,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          },
          {
            id: expect.any(Number),
            celebratedAt: null,
            completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"),
            grammarActivityId: null,
            tileKey: "passive-voice.test",
            tileKind: "grammar_test",
            userId: user.id,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          },
        ])
        expect(await selectCompletions(user.id)).toMatchObject([
          { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", userId: user.id },
          { tileKey: "passive-voice.test", tileKind: "grammar_test", userId: user.id },
        ])
      })
    })

    describe("異常系", () => {
      it("同じユーザーの同じマスは 2 行目を入れず、空を返す（ほかのユーザーの同じマスは入る）", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertInTransaction([buildSectionInput(user.id)])

        const second = await insertInTransaction([buildSectionInput(user.id, { completedAt: parseIsoDate("2026-12-04T02:00:00.000Z") })])
        const otherUser = await insertInTransaction([buildSectionInput(other.id)])

        expect(second).toEqual([])
        expect(otherUser).toHaveLength(1)
        expect(await selectCompletions(user.id)).toMatchObject([{ completedAt: parseIsoDate("2026-12-04T01:00:00.000Z") }])
      })

      it("同じ grammar_activity_id の 2 行目は別のマスでも入れず、空を返す（1 つの活動で埋めるマスは 1 つ。NULL は何行でも入る）", async () => {
        const user = await insertAttemptUser()
        await insertInTransaction([buildSectionInput(user.id, { grammarActivityId: 900 })])

        const second = await insertInTransaction([buildSectionInput(user.id, { grammarActivityId: 900, tileKey: "passive-voice.tenses-and-modals" })])
        const withoutActivity = await insertInTransaction([
          buildSectionInput(user.id, { tileKey: "passive-voice.by-and-phrases" }),
          buildSectionInput(user.id, { tileKey: "passive-voice.test", tileKind: "grammar_test" }),
        ])

        expect(second).toEqual([])
        expect(withoutActivity).toHaveLength(2)
        expect(await selectCompletions(user.id)).toMatchObject([
          { grammarActivityId: 900, tileKey: "passive-voice.basics" },
          { grammarActivityId: null, tileKey: "passive-voice.by-and-phrases" },
          { grammarActivityId: null, tileKey: "passive-voice.test" },
        ])
      })

      it.each([["reading"], ["vocabulary"], ["listening"]])(
        "文法の 2 つ（PATH_TILE_KINDS）に無い種類 %s は CHECK 制約で入らない",
        async (tileKind) => {
          const user = await insertAttemptUser()

          await expect(insertInTransaction([buildSectionInput(user.id, { tileKind: tileKind as never })])).rejects.toThrow()
          expect(await selectCompletions(user.id)).toEqual([])
        },
      )

      it("渡す行が無ければ DB を読まずに空を返す", async () => {
        expect(await insertInTransaction([])).toEqual([])
      })
    })
  })

  describe("findCompletions", () => {
    describe("正常系", () => {
      it("completed_at, id の順に返す", async () => {
        const user = await insertAttemptUser()
        const second = await insertPathCompletion(user.id, {
          completedAt: parseIsoDate("2026-12-04T02:00:00.000Z"),
          tileKey: "passive-voice.tenses-and-modals",
          tileKind: "grammar_section",
        })
        const first = await insertPathCompletion(user.id, {
          celebratedAt: parseIsoDate("2026-12-04T01:05:00.000Z"),
          completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"),
          tileKey: "passive-voice.basics",
          tileKind: "grammar_section",
        })
        const sameTime = await insertPathCompletion(user.id, {
          completedAt: parseIsoDate("2026-12-04T02:00:00.000Z"),
          tileKey: "passive-voice.by-and-phrases",
          tileKind: "grammar_section",
        })

        const completions = await learningPathRepository.findCompletions(user.id)

        expect(completions).toEqual([
          {
            id: first.id,
            celebratedAt: parseIsoDate("2026-12-04T01:05:00.000Z"),
            completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"),
            grammarActivityId: null,
            tileKey: "passive-voice.basics",
            tileKind: "grammar_section",
            userId: user.id,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          },
          expect.objectContaining({ id: second.id }),
          expect.objectContaining({ id: sameTime.id }),
        ])
      })

      it("primary から読むことを指定しても同じ行を返す", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })

        expect(await learningPathRepository.findCompletions(user.id, { fromPrimary: true })).toEqual([
          expect.objectContaining({ tileKey: "passive-voice.basics" }),
        ])
      })

      it("tx を渡すと、同じトランザクションで入れたばかりの行が見える", async () => {
        const user = await insertAttemptUser()
        let seen: string[] = []

        await expect(
          transactionRunner.run(async (tx) => {
            await learningPathRepository.insertCompletions([buildSectionInput(user.id)], tx)
            seen = (await learningPathRepository.findCompletions(user.id, { tx })).map((completion) => completion.tileKey)
            throw new RollbackForTest()
          }),
        ).rejects.toThrow(RollbackForTest)

        expect(seen).toEqual(["passive-voice.basics"])
        expect(await learningPathRepository.findCompletions(user.id)).toEqual([])
      })
    })

    describe("異常系", () => {
      it("ほかのユーザーの行は返さない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertPathCompletion(other.id, { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })

        expect(await learningPathRepository.findCompletions(user.id)).toEqual([])
      })
    })
  })

  describe("markCelebrated", () => {
    describe("正常系", () => {
      it("演出待ちでキーが合う行だけに時刻を入れ、更新した行を返す", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })
        await insertPathCompletion(user.id, { completedAt: parseIsoDate("2026-12-04T02:00:00.000Z"), tileKey: "passive-voice.test", tileKind: "grammar_test" })
        const celebratedAt = parseIsoDate("2026-12-04T03:00:00.000Z")

        const marked = await learningPathRepository.markCelebrated(user.id, ["passive-voice.basics", "passive-voice.practice"], celebratedAt)

        expect(marked).toEqual([expect.objectContaining({ celebratedAt, tileKey: "passive-voice.basics" })])
        expect(await selectCompletions(user.id)).toMatchObject([
          { celebratedAt, tileKey: "passive-voice.basics" },
          { celebratedAt: null, tileKey: "passive-voice.test" },
        ])
      })
    })

    describe("異常系", () => {
      it("2 回目は何も更新せず空を返し、時刻は 1 回目のまま", async () => {
        const user = await insertAttemptUser()
        await insertPathCompletion(user.id, { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })
        await learningPathRepository.markCelebrated(user.id, ["passive-voice.basics"], parseIsoDate("2026-12-04T03:00:00.000Z"))

        const second = await learningPathRepository.markCelebrated(user.id, ["passive-voice.basics"], parseIsoDate("2026-12-04T04:00:00.000Z"))

        expect(second).toEqual([])
        expect(await selectCompletions(user.id)).toMatchObject([{ celebratedAt: parseIsoDate("2026-12-04T03:00:00.000Z") }])
      })

      it("ほかのユーザーの同じキーの行は更新しない", async () => {
        const user = await insertAttemptUser()
        const other = await insertAttemptUser()
        await insertPathCompletion(other.id, { completedAt: parseIsoDate("2026-12-04T01:00:00.000Z"), tileKey: "passive-voice.basics", tileKind: "grammar_section" })

        expect(await learningPathRepository.markCelebrated(user.id, ["passive-voice.basics"], parseIsoDate("2026-12-04T03:00:00.000Z"))).toEqual([])
        expect(await selectCompletions(other.id)).toMatchObject([{ celebratedAt: null }])
      })

      it("キーが無ければ DB を読まずに空を返す", async () => {
        const user = await insertAttemptUser()

        expect(await learningPathRepository.markCelebrated(user.id, [], parseIsoDate("2026-12-04T03:00:00.000Z"))).toEqual([])
      })
    })
  })
})
