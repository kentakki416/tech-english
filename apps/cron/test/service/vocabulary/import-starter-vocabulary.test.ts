import type { StarterVocabularyCatalogEntry } from "@repo/domain"

import type { StarterVocabularyReplaceResult, StarterVocabularyRepository, StarterVocabularySaveInput } from "../../../src/repository"
import { importStarterVocabulary } from "../../../src/service/vocabulary/import-starter-vocabulary"

const NOW = new Date("2026-12-12T03:00:00.000Z")

/**
 * 見出し語と status だけを変えた教材の 1 語を作る
 */
const buildEntry = (lemma: string, status: StarterVocabularyCatalogEntry["status"]): StarterVocabularyCatalogEntry => ({
  category: "action-verbs",
  citation: "自作",
  difficulty: 1,
  lemma,
  meaningJa: "意味",
  noteJa: null,
  partOfSpeech: "動詞",
  sentence: `You can ${lemma} it.`,
  sentenceJa: "例文の和訳。",
  source: "docs",
  status,
  surface: lemma,
})

const ENTRIES = [buildEntry("ensure", "published"), buildEntry("omit", "draft"), buildEntry("revert", "published")]

/**
 * replaceAll が result を返す Repository の偽物を作る
 */
const createRepository = (result: StarterVocabularyReplaceResult) => {
  const replaceAll = vi.fn<(_entries: StarterVocabularySaveInput[], _now: Date) => Promise<StarterVocabularyReplaceResult>>(async () => result)
  const starterVocabularyRepository: Pick<StarterVocabularyRepository, "replaceAll"> = { replaceAll }
  return { replaceAll, starterVocabularyRepository }
}

describe("importStarterVocabulary", () => {
  describe("正常系", () => {
    it("下書きを含めるなら全部の語を、教材の並びを出す順（0 から）にし、status を外して保存する", async () => {
      const { replaceAll, starterVocabularyRepository } = createRepository({ deletedCount: 1, savedCount: 3 })

      const result = await importStarterVocabulary({ entries: ENTRIES, includeDrafts: true, now: NOW }, { starterVocabularyRepository })

      expect(result).toEqual({ deletedCount: 1, importedCount: 3, savedCount: 3, skippedDraftCount: 0 })
      const { status, ...ensure } = ENTRIES[0]
      expect(replaceAll).toHaveBeenCalledWith(
        [{ ...ensure, position: 0 }, expect.objectContaining({ lemma: "omit", position: 1 }), expect.objectContaining({ lemma: "revert", position: 2 })],
        NOW,
      )
      expect(replaceAll.mock.calls[0][0].every((entry) => !("status" in entry))).toBe(true)
    })

    it("下書きを含めないなら公開の語だけを、詰めた出す順で保存し、外した下書きの数を返す", async () => {
      const { replaceAll, starterVocabularyRepository } = createRepository({ deletedCount: 0, savedCount: 0 })

      const result = await importStarterVocabulary({ entries: ENTRIES, includeDrafts: false, now: NOW }, { starterVocabularyRepository })

      expect(result).toEqual({ deletedCount: 0, importedCount: 2, savedCount: 0, skippedDraftCount: 1 })
      expect(replaceAll.mock.calls[0][0].map((entry) => [entry.lemma, entry.position])).toEqual([["ensure", 0], ["revert", 1]])
    })

    it("出す語が無ければ空で保存する（テーブルの行は全部消える）", async () => {
      const { replaceAll, starterVocabularyRepository } = createRepository({ deletedCount: 2, savedCount: 0 })

      const result = await importStarterVocabulary({ entries: [buildEntry("omit", "draft")], includeDrafts: false, now: NOW }, { starterVocabularyRepository })

      expect(result).toEqual({ deletedCount: 2, importedCount: 0, savedCount: 0, skippedDraftCount: 1 })
      expect(replaceAll).toHaveBeenCalledWith([], NOW)
    })
  })

  describe("異常系", () => {
    it("Repository が throw したら、そのまま伝える", async () => {
      const replaceAll = vi.fn(async () => {
        throw new Error("db connection failed")
      })

      await expect(
        importStarterVocabulary({ entries: ENTRIES, includeDrafts: true, now: NOW }, { starterVocabularyRepository: { replaceAll } }),
      ).rejects.toThrow("db connection failed")
    })
  })
})
