import { describeCardSource, describeMeaningSource, hasReachedDailyNewWordLimit } from "@/features/vocabulary/vocabulary-session"

describe("describeCardSource", () => {
  describe("正常系", () => {
    it("問題で出会った単語は問題の題名", () => {
      expect(describeCardSource({ citation: null, passage: { id: 5, title: "Synchronizing with Effects" } })).toBe("Synchronizing with Effects より")
    })

    it("最初の束の単語は例文の出典。この教材のために書いた例文（自作）は「オリジナルの例文」", () => {
      expect(describeCardSource({ citation: "自作", passage: null })).toBe("オリジナルの例文")
      expect(describeCardSource({ citation: "公式ドキュメント（CC BY 4.0）", passage: null })).toBe("例文：公式ドキュメント（CC BY 4.0）")
    })
  })

  describe("異常系", () => {
    it("問題も出典も無ければ null", () => {
      expect(describeCardSource({ citation: null, passage: null })).toBeNull()
    })
  })
})

describe("describeMeaningSource", () => {
  describe("正常系", () => {
    it.each([
      ["dictionary", "英和辞書（一般的な意味）"],
      ["glossary", "この文での意味"],
      ["starter", "この文での意味"],
    ] as const)("%s は %s", (meaningSource, label) => {
      expect(describeMeaningSource(meaningSource)).toBe(label)
    })
  })
})

describe("hasReachedDailyNewWordLimit", () => {
  const FREE_USAGE = { vocabulary_cards: { limit: 200, used: 50 }, vocabulary_daily_reviews: { limit: 20, used: 0 } }

  describe("正常系", () => {
    it.each([
      ["上限まで出し終え、まだ出ていない単語が残っている日は true", { new_count: 297, today_new_count: 0, usage: FREE_USAGE }, true],
      ["今日出す新しい単語がまだあれば false", { new_count: 297, today_new_count: 20, usage: FREE_USAGE }, false],
      ["まだ出ていない単語が無ければ false", { new_count: 0, today_new_count: 0, usage: FREE_USAGE }, false],
      [
        "Free のカードの数の上限で止まっている日は、明日も出ないので false",
        { new_count: 297, today_new_count: 0, usage: { ...FREE_USAGE, vocabulary_cards: { limit: 200, used: 200 } } },
        false,
      ],
    ])("%s", (_, summary, expected) => {
      expect(hasReachedDailyNewWordLimit(summary)).toBe(expected)
    })
  })
})
