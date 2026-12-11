import { type GrammarExampleSource, countGrammarSectionExercises, filterVisibleGrammarCatalog, findTopGrammarExampleSources, sumGrammarSectionMinutes } from "@repo/domain"

import { buildGrammarCatalogFixture } from "../fixture/grammar-catalog"

/**
 * fixture のカタログから key の章を探して返す。無ければ throw する
 */
const findChapter = (key: string) => {
  const chapter = buildGrammarCatalogFixture().parts.flatMap((part) => part.chapters).find((candidate) => candidate.key === key)
  if (!chapter) throw new Error(`chapter not found: ${key}`)
  return chapter
}

describe("filterVisibleGrammarCatalog", () => {
  describe("正常系", () => {
    it("下書きを含めないと公開した章だけが残り、章が残らない部も消える", () => {
      const catalog = filterVisibleGrammarCatalog(buildGrammarCatalogFixture(), { includeDrafts: false })

      expect(catalog.parts.map((part) => ({ chapters: part.chapters.map((chapter) => chapter.key), key: part.key }))).toEqual([
        { chapters: ["alpha"], key: "basics" },
      ])
    })

    it("下書きを含めると全部の章が元の順で残る（同じ参照を返す）", () => {
      const original = buildGrammarCatalogFixture()

      expect(filterVisibleGrammarCatalog(original, { includeDrafts: true })).toBe(original)
    })
  })
})

/**
 * fixture の alpha の章の例文を、節ごとに sourcesBySection の出どころを持つ例文に置き換えた章を返す
 */
const replaceAlphaExampleSources = (sourcesBySection: GrammarExampleSource[][]) => {
  const chapter = findChapter("alpha")
  const example = chapter.sections[0].examples[0]
  return {
    ...chapter,
    sections: chapter.sections.map((section, index) => ({
      ...section,
      examples: (sourcesBySection[index] ?? []).map((source, exampleIndex) => ({ ...example, id: `${section.key}-${exampleIndex}`, source })),
    })),
  }
}

describe("findTopGrammarExampleSources", () => {
  describe("正常系", () => {
    it("章の全部の節の例文の出どころを数え、多い順に 2 つまで返す", () => {
      expect(findTopGrammarExampleSources(replaceAlphaExampleSources([["log", "chat"], ["log", "docs", "log"]]))).toEqual(["log", "chat"])
    })

    it("同じ数なら、例文に出てくる順ではなく GRAMMAR_EXAMPLE_SOURCES の順（境界値）", () => {
      expect(findTopGrammarExampleSources(replaceAlphaExampleSources([["log", "chat"], ["chat", "log"]]))).toEqual(["chat", "log"])
      expect(findTopGrammarExampleSources(findChapter("alpha"))).toEqual(["docs", "error_message"])
    })

    it("出どころが 1 種類なら 1 つ", () => {
      expect(findTopGrammarExampleSources(replaceAlphaExampleSources([["docs"], ["docs"]]))).toEqual(["docs"])
    })
  })

  describe("異常系", () => {
    it("例文が無ければ空", () => {
      expect(findTopGrammarExampleSources(findChapter("beta"))).toEqual([])
    })
  })
})

describe("sumGrammarSectionMinutes・countGrammarSectionExercises", () => {
  describe("正常系", () => {
    it("節の所要時間と設問の数を合計する（章末テストを含めない）", () => {
      const chapter = findChapter("alpha")

      expect(sumGrammarSectionMinutes(chapter)).toBe(3 + 5)
      expect(countGrammarSectionExercises(chapter)).toBe(3 + 2)
    })
  })
})
