import { PLANS } from "../../src/const/plan"
import { isGrammarChapterLocked, listLockedGrammarChapterKeys } from "../../src/rules/grammar-catalog"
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
