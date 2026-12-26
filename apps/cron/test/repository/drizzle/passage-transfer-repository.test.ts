import { DrizzleClient, passageGlossaryEntries, passages, questions, readingAttempts, sourceDocuments, sources, sourceTags, tags } from "@repo/db"

import { type ImportTargetState, type PassageImportPlan, planPassageImport } from "../../../src/lib/passage-transfer"
import { DrizzlePassageTransferRepository } from "../../../src/repository/drizzle"
import {
  buildExistingPassage,
  buildStoredSource,
  buildTransferFile,
  buildTransferPassage,
  buildTransferSource,
} from "../../lib/passage-transfer/helpers"

const NOW = new Date("2026-12-20T03:00:00.000Z")

/**
 * 偽のトランザクションが記録した 1 文（どの操作を、どのテーブルに、どの値で）
 */
type RecordedQuery = {
  lock?: string
  operation: "delete" | "insert" | "select" | "update"
  set?: Record<string, unknown>
  table?: unknown
  values?: Array<Record<string, unknown>>
}

/**
 * 記録した 1 文に対して、偽の DB が返す行を決める（insert の行は values から id を振って作る）
 */
const resolveRows = (query: RecordedQuery, updatedRows: unknown[]): unknown[] => {
  const values = query.values ?? []
  if (query.operation === "update") return updatedRows
  if (query.operation === "insert" && query.table === sources) return values.map((row, index) => ({ ...row, id: 10 + index }))
  if (query.operation === "insert" && query.table === passages) return values.map((row, index) => ({ ...row, id: 1000 + index }))
  if (query.operation === "insert" && query.table === passageGlossaryEntries) return values.map((row, index) => ({ ...row, id: 5000 + index }))
  if (query.operation === "select" && query.table === tags) return [{ id: 70, name: "Frontend" }]
  if (query.operation === "select" && query.table === sourceDocuments) return [{ id: 300, path: "docs/getting-started.md", sourceId: 20 }, { id: 301, path: "docs/getting-started.md", sourceId: 10 }]
  return []
}

/**
 * トランザクションの中の select・insert・update・delete を順に記録する偽の DB client を作る。置き換えの UPDATE は updatedRows を返す
 */
const createFakeTransactionDb = (options: { updatedRows: unknown[] }) => {
  const queries: RecordedQuery[] = []
  /**
   * 1 文の組み立てを記録し、await すると resolveRows の行になる値（Drizzle のクエリビルダーと同じ形）を作る
   */
  const recordQuery = (query: RecordedQuery) => {
    queries.push(query)
    const builder = {
      for: (strength: string) => {
        query.lock = strength
        return builder
      },
      from: (table: unknown) => {
        query.table = table
        return builder
      },
      onConflictDoNothing: () => builder,
      returning: () => builder,
      set: (values: Record<string, unknown>) => {
        query.set = values
        return builder
      },
      then: async (onFulfilled: (value: unknown[]) => unknown, onRejected?: (reason: unknown) => unknown) =>
        Promise.resolve(resolveRows(query, options.updatedRows)).then(onFulfilled, onRejected),
      values: (values: Array<Record<string, unknown>>) => {
        query.values = values
        return builder
      },
      where: () => builder,
    }
    return builder
  }
  const tx = {
    delete: (table: unknown) => recordQuery({ operation: "delete", table }),
    insert: (table: unknown) => recordQuery({ operation: "insert", table }),
    select: () => recordQuery({ operation: "select" }),
    update: (table: unknown) => recordQuery({ operation: "update", table }),
  }
  const transaction = vi.fn(async (callback: (_tx: unknown) => Promise<unknown>) => callback(tx))
  return { db: { transaction } as unknown as DrizzleClient, queries }
}

/**
 * 記録した文のうち、table に書いた（insert・update・delete）ものだけを返す
 */
const findWrites = (queries: RecordedQuery[], table: unknown): RecordedQuery[] =>
  queries.filter((query) => query.table === table && query.operation !== "select")

/**
 * 解説だけを直した問題で、移す先の同じ問題（id 200）を置き換える計画を作る
 */
const buildReplacePlan = (target: Partial<ImportTargetState> = {}): PassageImportPlan => {
  const changed = buildTransferPassage()
  changed.questions[0] = { ...changed.questions[0], explanationJa: "直した解説" }
  return planPassageImport(
    buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [changed] }] }),
    { passages: [buildExistingPassage()], sources: [buildStoredSource({ id: 20 })], tagNames: ["Frontend"], ...target },
  )
}

describe("DrizzlePassageTransferRepository", () => {
  describe("applyImport", () => {
    describe("正常系", () => {
      it("足すソースを無効のまま足してタグを付け、問題・用語集・設問をそれぞれ 1 文で足す。語義の設問の対象は足した用語集の id にする", async () => {
        const fake = createFakeTransactionDb({ updatedRows: [] })
        const plan = planPassageImport(buildTransferFile(), { passages: [], sources: [], tagNames: [] })

        await new DrizzlePassageTransferRepository(fake.db).applyImport(plan, NOW)

        const [sourceInsert] = findWrites(fake.queries, sources)
        expect(sourceInsert.values?.[0]).not.toHaveProperty("isEnabled")
        expect(sourceInsert.values?.[0]).not.toHaveProperty("tags")
        expect(findWrites(fake.queries, tags)[0].values).toEqual([{ color: "blue", name: "Frontend" }])
        expect(findWrites(fake.queries, sourceTags)[0].values).toEqual([{ sourceId: 10, tagId: 70 }])
        expect(findWrites(fake.queries, passages)).toHaveLength(1)
        expect(findWrites(fake.queries, passages)[0].values?.[0]).toMatchObject({
          publishedAt: new Date("2026-12-05T00:00:00.000Z"),
          sourceDocumentId: 301,
          status: "published",
        })
        const [questionInsert] = findWrites(fake.queries, questions)
        expect(questionInsert.values?.map((row) => [row.passageId, row.targetGlossaryEntryId])).toEqual([[1000, null], [1000, 5000]])
        expect(questionInsert.values?.[0]).not.toHaveProperty("targetGlossaryIndex")
      })

      it("置き換える問題は、行を FOR UPDATE で取ってから挑戦が無いことを条件に書き換え、設問・用語集を消してから入れ直す", async () => {
        const fake = createFakeTransactionDb({ updatedRows: [{ id: 200 }] })

        await new DrizzlePassageTransferRepository(fake.db).applyImport(buildReplacePlan(), NOW)

        const lockIndex = fake.queries.findIndex((query) => query.operation === "select" && query.table === passages && query.lock === "update")
        const updateIndex = fake.queries.findIndex((query) => query.operation === "update" && query.table === passages)
        const attemptCheckIndex = fake.queries.findIndex((query) => query.operation === "select" && query.table === readingAttempts)
        expect(lockIndex).toBeGreaterThanOrEqual(0)
        expect(lockIndex).toBeLessThan(updateIndex)
        expect(attemptCheckIndex).toBeGreaterThan(lockIndex)
        expect(fake.queries[updateIndex].set).toMatchObject({ publishedAt: NOW, sourceDocumentId: 300, status: "published" })
        expect(findWrites(fake.queries, passages).filter((query) => query.operation === "insert")).toEqual([])

        const order = fake.queries
          .filter((query) => query.operation !== "select" && (query.table === questions || query.table === passageGlossaryEntries))
          .map((query) => `${query.operation}:${query.table === questions ? "questions" : "glossary"}`)
        expect(order).toEqual(["delete:questions", "delete:glossary", "insert:glossary", "insert:questions"])
        expect(findWrites(fake.queries, questions)[1].values?.map((row) => [row.passageId, row.explanationJa])[0]).toEqual([200, "直した解説"])
      })

      it("移す先にあるソースは書かない（列が違っても update しない）", async () => {
        const fake = createFakeTransactionDb({ updatedRows: [{ id: 200 }] })

        await new DrizzlePassageTransferRepository(fake.db).applyImport(
          buildReplacePlan({ sources: [buildStoredSource({ id: 20, includeGlobs: ["src/**"], name: "Admin で直した名前" })] }),
          NOW,
        )

        expect(findWrites(fake.queries, sources)).toEqual([])
        expect(findWrites(fake.queries, sourceTags)).toEqual([])
      })
    })

    describe("異常系", () => {
      it("置き換えの UPDATE が 0 行（計画の後で挑戦が入った）なら throw する", async () => {
        const fake = createFakeTransactionDb({ updatedRows: [] })

        await expect(new DrizzlePassageTransferRepository(fake.db).applyImport(buildReplacePlan(), NOW))
          .rejects.toThrow("passage 200 got an attempt after the plan was made")
        expect(findWrites(fake.queries, questions)).toEqual([])
      })

      it("そのまま（unchanged）・飛ばす（skip）問題は何も書かない", async () => {
        const fake = createFakeTransactionDb({ updatedRows: [] })
        const changed = buildTransferPassage({ title: "Renamed" })
        const plan = planPassageImport(
          buildTransferFile({ sources: [{ ...buildTransferSource(), passages: [buildTransferPassage({ contentHash: "hash-2" }), changed] }] }),
          {
            passages: [
              buildExistingPassage({
                id: 201,
                contentHash: "hash-2",
                published: { passage: buildTransferPassage({ contentHash: "hash-2" }), source: buildStoredSource({ id: 20 }) },
              }),
              buildExistingPassage({ hasAttempts: true }),
            ],
            sources: [buildStoredSource({ id: 20 })],
            tagNames: ["Frontend"],
          },
        )
        expect(plan.sources[0].passages.map((step) => step.action)).toEqual(["unchanged", "skip"])

        await new DrizzlePassageTransferRepository(fake.db).applyImport(plan, NOW)

        expect(fake.queries.filter((query) => query.operation !== "select")).toEqual([])
      })
    })
  })
})
