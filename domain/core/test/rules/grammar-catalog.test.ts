import { PLANS } from "../../src/const/plan"
import { isGrammarChapterLocked, listLockedGrammarChapterKeys, summarizeGrammarChapterCompletion } from "../../src/rules/grammar-catalog"
import { getEntitlements } from "../../src/rules/plan"
import type { GrammarCatalog, GrammarCatalogChapter } from "../../src/types/grammar-catalog"

/**
 * 節の無い章を作る。key と requiredPlan だけを変える
 */
const buildChapter = (key: string, requiredPlan: GrammarCatalogChapter["requiredPlan"]): GrammarCatalogChapter => ({
  description: `${key} の説明`,
  goalsJa: [],
  key,
  number: 1,
  requiredPlan,
  sections: [],
  status: "published",
  test: { chapterKey: key, exercises: [], key: `${key}.test`, minutes: 10, status: "published", title: `${key} の章末テスト` },
  title: key,
})

const CATALOG: GrammarCatalog = {
  parts: [
    { chapters: [buildChapter("basic-one", "free"), buildChapter("basic-two", "free")], key: "basics", level: "basic", title: "基礎編" },
    { chapters: [buildChapter("inter-one", "pro")], key: "intermediate", level: "intermediate", title: "中級編" },
  ],
}

describe("isGrammarChapterLocked", () => {
  describe("正常系", () => {
    it("Pro の章は Free で鍵がかかる", () => {
      expect(isGrammarChapterLocked({ chapter: { requiredPlan: "pro" }, plan: "free" })).toBe(true)
    })

    it("Pro の章は Pro で鍵がかからない", () => {
      expect(isGrammarChapterLocked({ chapter: { requiredPlan: "pro" }, plan: "pro" })).toBe(false)
    })

    it("Free の章はどのプランでも鍵がかからない", () => {
      expect(isGrammarChapterLocked({ chapter: { requiredPlan: "free" }, plan: "free" })).toBe(false)
      expect(isGrammarChapterLocked({ chapter: { requiredPlan: "free" }, plan: "pro" })).toBe(false)
    })

    it.each(PLANS)("%s の canPracticeAllGrammarChapters（プランの画面の比較の表に出す）は、一番上のプランの章に鍵がかからないことと同じ", (plan) => {
      expect(getEntitlements(plan).canPracticeAllGrammarChapters).toBe(!isGrammarChapterLocked({ chapter: { requiredPlan: PLANS[PLANS.length - 1] }, plan }))
    })
  })
})

describe("listLockedGrammarChapterKeys", () => {
  describe("正常系", () => {
    it("Free では Pro の章のキーだけを返す", () => {
      expect(listLockedGrammarChapterKeys(CATALOG, "free")).toEqual(new Set(["inter-one"]))
    })

    it("Pro では空", () => {
      expect(listLockedGrammarChapterKeys(CATALOG, "pro")).toEqual(new Set())
    })
  })

  describe("境界値", () => {
    it("章の無い目次は空", () => {
      expect(listLockedGrammarChapterKeys({ parts: [] }, "free")).toEqual(new Set())
    })
  })
})

describe("summarizeGrammarChapterCompletion", () => {
  /**
   * 章のキーと節の名前（sectionNames）から、中身の無い節を持つ章を作る
   */
  const buildChapterWithSections = (key: string, sectionNames: string[]): GrammarCatalogChapter => ({
    ...buildChapter(key, "free"),
    sections: sectionNames.map((name, index) => ({
      blocks: [],
      chapterKey: key,
      examples: [],
      exercises: [],
      figures: [],
      key: `${key}.${name}`,
      kind: "read",
      minutes: 10,
      name,
      number: index + 1,
      status: "published",
      summary: "",
      title: name,
    })),
  })
  const CATALOG_WITH_SECTIONS: GrammarCatalog = {
    parts: [
      { chapters: [buildChapterWithSections("one", ["a", "b"]), buildChapterWithSections("two", ["a"])], key: "basics", level: "basic", title: "基礎編" },
      { chapters: [buildChapterWithSections("three", ["a"])], key: "intermediate", level: "intermediate", title: "中級編" },
    ],
  }
  const DONE = new Date("2026-12-01T00:00:00Z")

  describe("正常系", () => {
    it("全部の節を完了して章末テストを採点した章だけを数え、章の数は全部の部の章を数える", () => {
      expect(summarizeGrammarChapterCompletion(CATALOG_WITH_SECTIONS, [
        { completedAt: DONE, sectionKey: "one.a" },
        { completedAt: DONE, sectionKey: "one.b" },
        { completedAt: DONE, sectionKey: "one.test" },
        { completedAt: DONE, sectionKey: "two.a" },
      ])).toEqual({ chapterCount: 3, completedChapterCount: 1 })
    })
  })

  describe("異常系", () => {
    it("節の 1 つが始めただけ（完了の時刻が無い）なら、章末テストを採点していても数えない", () => {
      expect(summarizeGrammarChapterCompletion(CATALOG_WITH_SECTIONS, [
        { completedAt: DONE, sectionKey: "one.a" },
        { completedAt: null, sectionKey: "one.b" },
        { completedAt: DONE, sectionKey: "one.test" },
      ])).toEqual({ chapterCount: 3, completedChapterCount: 0 })
    })

    it("節の無い章は、章末テストを採点しても数えない", () => {
      expect(summarizeGrammarChapterCompletion(CATALOG, [{ completedAt: DONE, sectionKey: "basic-one.test" }])).toEqual({ chapterCount: 3, completedChapterCount: 0 })
    })

    it("進みが無ければ 0", () => {
      expect(summarizeGrammarChapterCompletion(CATALOG_WITH_SECTIONS, [])).toEqual({ chapterCount: 3, completedChapterCount: 0 })
    })
  })
})
