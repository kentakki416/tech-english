import { attachAdjacentPunctuationToCode, removeInlineCodeMarks } from "@/libs/inline-code"

describe("attachAdjacentPunctuationToCode", () => {
  describe("正常系", () => {
    it("コードの直前の開き括弧と、直後の閉じ括弧・句読点の連なりを、隣の部品から外してコードの before・after に移す", () => {
      expect(attachAdjacentPunctuationToCode([
        { isCode: false, text: "間に入ることもある（" },
        { isCode: true, text: "The CLI now supports ..." },
        { isCode: false, text: "）。次の文" },
      ])).toEqual([
        { isCode: false, text: "間に入ることもある" },
        { after: { isCode: false, text: "）。" }, before: { isCode: false, text: "（" }, isCode: true, text: "The CLI now supports ..." },
        { isCode: false, text: "次の文" },
      ])
    })

    it.each([
      ["中黒", "・"],
      ["読点", "、"],
    ])("2 つのコードの間が%sだけなら、前のコードの after に入れ、空になった部品は除く", (_punctuationName, punctuation) => {
      expect(attachAdjacentPunctuationToCode([
        { isCode: true, text: "in Tokyo" },
        { isCode: false, text: punctuation },
        { isCode: true, text: "at noon" },
      ])).toEqual([
        { after: { isCode: false, text: punctuation }, isCode: true, text: "in Tokyo" },
        { isCode: true, text: "at noon" },
      ])
    })

    it("2 つのコードの間の「）（」は、閉じ括弧を前のコードの after に、開き括弧を後ろのコードの before に分ける", () => {
      expect(attachAdjacentPunctuationToCode([
        { isCode: false, text: "（" },
        { isCode: true, text: "was rejected" },
        { isCode: false, text: "）（" },
        { isCode: true, text: "is rejected" },
        { isCode: false, text: "）" },
      ])).toEqual([
        { after: { isCode: false, text: "）" }, before: { isCode: false, text: "（" }, isCode: true, text: "was rejected" },
        { after: { isCode: false, text: "）" }, before: { isCode: false, text: "（" }, isCode: true, text: "is rejected" },
      ])
    })

    it("英語の括弧・句読点とコロンも移す", () => {
      expect(attachAdjacentPunctuationToCode([
        { isCode: false, text: "Run it (" },
        { isCode: true, text: "npm test" },
        { isCode: false, text: "): done" },
      ])).toEqual([
        { isCode: false, text: "Run it " },
        { after: { isCode: false, text: "):" }, before: { isCode: false, text: "(" }, isCode: true, text: "npm test" },
        { isCode: false, text: " done" },
      ])
    })

    it("移した約物には、元の部品のほかの項目（太字かどうか）をそのまま付ける", () => {
      expect(attachAdjacentPunctuationToCode([
        { bold: true, isCode: false, text: "主語（" },
        { bold: false, isCode: true, text: "The CLI" },
        { bold: false, isCode: false, text: "）が来る" },
      ])).toEqual([
        { bold: true, isCode: false, text: "主語" },
        { after: { bold: false, isCode: false, text: "）" }, before: { bold: true, isCode: false, text: "（" }, bold: false, isCode: true, text: "The CLI" },
        { bold: false, isCode: false, text: "が来る" },
      ])
    })

    it("コードに接していない括弧・句読点と、コードの前の閉じ括弧・後ろの開き括弧は動かさない", () => {
      const parts = [
        { isCode: false, text: "説明（注）" },
        { isCode: true, text: "was rejected" },
        { isCode: false, text: "（注） を読む。" },
        { isCode: true, text: "config.json" },
        { isCode: false, text: " を開く" },
      ]

      expect(attachAdjacentPunctuationToCode(parts)).toEqual(parts)
    })
  })
})

describe("removeInlineCodeMarks", () => {
  describe("正常系", () => {
    it("インラインコードを囲むバッククォートだけを外す", () => {
      expect(removeInlineCodeMarks("Constraint Checking in `UPDATE` Statements")).toBe("Constraint Checking in UPDATE Statements")
    })

    it("バッククォートの無い文はそのまま返す", () => {
      expect(removeInlineCodeMarks("Responding to events")).toBe("Responding to events")
    })
  })

  describe("異常系", () => {
    it("対になっていないバッククォートは、コードの印ではないので残す", () => {
      expect(removeInlineCodeMarks("Use ` to quote")).toBe("Use ` to quote")
    })
  })
})
