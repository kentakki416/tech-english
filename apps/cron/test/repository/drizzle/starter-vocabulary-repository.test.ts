import { createDrizzleClient, DrizzleClient } from "@repo/db"

import type { StarterVocabularySaveInput } from "../../../src/repository"
import { DrizzleStarterVocabularyRepository } from "../../../src/repository/drizzle"

const NOW = new Date("2026-12-12T03:00:00.000Z")

const ENSURE: StarterVocabularySaveInput = {
  category: "action-verbs",
  citation: "自作",
  difficulty: 1,
  lemma: "ensure",
  meaningJa: "確実にする",
  noteJa: null,
  partOfSpeech: "動詞",
  position: 0,
  sentence: "Ensure that the port is free.",
  sentenceJa: "ポートが空いていることを確かめてください。",
  source: "docs",
  surface: "Ensure",
}

const OMIT: StarterVocabularySaveInput = { ...ENSURE, lemma: "omit", position: 1, sentence: "You can omit the slash.", surface: "omit" }

/**
 * 記録したクエリを SQL の文字列に組み立て直す、接続しない実物の client（Pool は最初のクエリまで接続しない）
 */
const renderClient = createDrizzleClient({ url: "postgresql://user:password@127.0.0.1:1/unused" })

/**
 * SQL の文字列のバインド変数の番号（$1, $2, ...）を $? にそろえ、改行と空白は 1 つの空白にする
 */
const normalizeSql = (text: string): string => text.replace(/\$\d+/g, "$?").replace(/\s+/g, " ").trim()

type RecordedCall = { args: unknown[]; method: string }

/**
 * クエリビルダーのメソッドの呼び出しを記録し、await すると result を返す偽物
 */
const createRecordingQuery = (result: unknown, calls: RecordedCall[]): object => {
  const query: object = new Proxy({}, {
    get: (_target, property) => {
      if (property === "then") {
        return async (onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) =>
          Promise.resolve(result).then(onFulfilled, onRejected)
      }
      return (...args: unknown[]) => {
        calls.push({ args, method: String(property) })
        return query
      }
    },
  })
  return query
}

/**
 * トランザクションの delete / insert を記録する偽物。results はクエリを始めた順に返す値
 */
const createFakeDb = (results: unknown[]) => {
  const queries: RecordedCall[][] = []
  /**
   * method でクエリを始める関数を作る。呼ばれたら、呼び出しの記録を queries に足し、results の次の値を返す記録するクエリの偽物を返す
   */
  const startQuery = (method: string) => (...args: unknown[]) => {
    const calls: RecordedCall[] = [{ args, method }]
    const result = results[queries.length]
    queries.push(calls)
    return createRecordingQuery(result, calls)
  }
  const transaction = vi.fn(async (callback: (_tx: unknown) => Promise<unknown>) => callback({ delete: startQuery("delete"), insert: startQuery("insert") }))
  return { db: { select: startQuery("select"), transaction } as unknown as DrizzleClient, queries, transaction }
}

/**
 * 記録した呼び出しを実物の client で組み立て直して SQL にする
 */
const renderQuery = (calls: RecordedCall[] | undefined) => {
  if (!calls) throw new Error("query was not recorded")
  const builder = calls.reduce<unknown>((current, call) => {
    const method = (current as Record<string, ((...args: unknown[]) => unknown) | undefined>)[call.method]
    if (!method) throw new Error(`unknown method: ${call.method}`)
    return method.apply(current, call.args)
  }, renderClient) as { toSQL: () => { params: unknown[]; sql: string } }
  const query = builder.toSQL()
  return { params: query.params, sql: normalizeSql(query.sql) }
}

describe("DrizzleStarterVocabularyRepository", () => {
  afterAll(async () => {
    await renderClient.$disconnect()
  })

  describe("findPronunciationSources", () => {
    describe("正常系", () => {
      it("見出し語が渡した語のどれかに当たる行の、見出し語・品詞・表記を読む", async () => {
        const rows = [{ lemma: "lgtm", partOfSpeech: "熟語", surface: "LGTM" }]
        const fake = createFakeDb([rows])

        const result = await new DrizzleStarterVocabularyRepository(fake.db).findPronunciationSources(["lgtm", "cache"])

        expect(result).toEqual(rows)
        const query = renderQuery(fake.queries[0])
        expect(query.sql).toMatch(/^select .*"lemma", .*"part_of_speech", .*"surface" from "starter_vocabulary_entries" where .*"lemma" in \(\$\?, \$\?\)$/)
        expect(query.params).toEqual(["lgtm", "cache"])
      })
    })

    describe("異常系", () => {
      it("見出し語が無ければ、クエリを流さずに空を返す", async () => {
        const fake = createFakeDb([])

        expect(await new DrizzleStarterVocabularyRepository(fake.db).findPronunciationSources([])).toEqual([])
        expect(fake.queries).toHaveLength(0)
      })
    })
  })

  describe("replaceAll", () => {
    describe("正常系", () => {
      it("1 つのトランザクションで、渡した見出し語に無い行を消し、残りを見出し語で upsert する（中身が同じ行は書き換えない）", async () => {
        const fake = createFakeDb([{ rowCount: 2 }, { rowCount: 1 }])

        const result = await new DrizzleStarterVocabularyRepository(fake.db).replaceAll([ENSURE, OMIT], NOW)

        expect(result).toEqual({ deletedCount: 2, savedCount: 1 })
        expect(fake.transaction).toHaveBeenCalledTimes(1)
        const deletion = renderQuery(fake.queries[0])
        expect(deletion.sql).toContain("delete from \"starter_vocabulary_entries\" where")
        expect(deletion.sql).toContain("\"lemma\" not in ($?, $?)")
        expect(deletion.params).toEqual(["ensure", "omit"])
        expect(fake.queries[1]?.find((call) => call.method === "values")?.args[0]).toEqual([
          { ...ENSURE, updatedAt: NOW },
          { ...OMIT, updatedAt: NOW },
        ])
        const upsert = renderQuery(fake.queries[1])
        expect(upsert.sql).toContain("on conflict (\"lemma\") do update set")
        expect(upsert.sql).toContain("\"meaning_ja\" = excluded.\"meaning_ja\"")
        expect(upsert.sql).toContain("\"sentence_ja\" = excluded.\"sentence_ja\"")
        expect(upsert.sql).toContain("\"position\" = excluded.\"position\"")
        expect(upsert.sql).toContain([
          "IS DISTINCT FROM (excluded.\"category\", excluded.\"citation\", excluded.\"difficulty\", excluded.\"meaning_ja\", excluded.\"note_ja\",",
          " excluded.\"part_of_speech\", excluded.\"position\", excluded.\"sentence\", excluded.\"sentence_ja\", excluded.\"source\", excluded.\"surface\")",
        ].join(""))
      })

      it("語が無ければ全部の行を消し、insert しない", async () => {
        const fake = createFakeDb([{ rowCount: 3 }])

        const result = await new DrizzleStarterVocabularyRepository(fake.db).replaceAll([], NOW)

        expect(result).toEqual({ deletedCount: 3, savedCount: 0 })
        expect(fake.queries).toHaveLength(1)
        expect(renderQuery(fake.queries[0]).sql).toBe("delete from \"starter_vocabulary_entries\" where true")
      })

      it("ドライバが rowCount を返さなければ 0 と数える", async () => {
        const fake = createFakeDb([{ rowCount: null }, { rowCount: null }])

        expect(await new DrizzleStarterVocabularyRepository(fake.db).replaceAll([ENSURE], NOW)).toEqual({ deletedCount: 0, savedCount: 0 })
      })
    })

    describe("異常系", () => {
      it("トランザクションが throw したら、そのまま伝える", async () => {
        const transaction = vi.fn(async () => {
          throw new Error("db connection failed")
        })

        await expect(new DrizzleStarterVocabularyRepository({ transaction } as unknown as DrizzleClient).replaceAll([ENSURE], NOW)).rejects.toThrow("db connection failed")
      })
    })
  })
})
