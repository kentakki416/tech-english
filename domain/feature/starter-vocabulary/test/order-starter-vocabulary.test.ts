import { orderStarterVocabularyEntries } from "../src/builder/order-starter-vocabulary"

/**
 * 分野・難しさ・見出し語だけの語を作る
 */
const buildEntry = (category: string, difficulty: number, lemma: string) => ({ category, difficulty, lemma })

describe("orderStarterVocabularyEntries", () => {
  describe("正常系", () => {
    it("難しさの低い順にし、同じ難しさの中は最初に出てきた分野の順に 1 語ずつ回す。分野の中の順は変えない", () => {
      const entries = [
        buildEntry("nouns", 2, "caveat"),
        buildEntry("nouns", 1, "behavior"),
        buildEntry("nouns", 1, "requirement"),
        buildEntry("nouns", 1, "scope"),
        buildEntry("verbs", 1, "specify"),
        buildEntry("idioms", 3, "under the hood"),
        buildEntry("idioms", 1, "by default"),
        buildEntry("verbs", 2, "revert"),
      ]

      expect(orderStarterVocabularyEntries(entries).map((entry) => entry.lemma)).toEqual([
        "behavior",
        "specify",
        "by default",
        "requirement",
        "scope",
        "caveat",
        "revert",
        "under the hood",
      ])
    })
  })

  describe("異常系", () => {
    it("語が無ければ空", () => {
      expect(orderStarterVocabularyEntries([])).toEqual([])
    })
  })
})
