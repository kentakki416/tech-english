import type { GrammarBlock } from "@repo/api-schema"

import { buildGrammarTableLabel, hasRowHeaderColumn, listSectionHeadings } from "@/features/grammar/grammar-table"

/**
 * 文法の表のセル（太字でもコードでもない 1 つの文字の並び）を作る
 */
const buildCell = (text: string) => [{ bold: false, code: false, text }]

/**
 * level の見出しのブロックを、text を文字にして作る
 */
const buildHeading = (level: 2 | 3, text: string): GrammarBlock => ({ anchor: text, level, text, type: "heading" })

/**
 * 「意味・例」の見出しの行を持つ表のブロックを作る
 */
const buildMeaningTable = (): GrammarBlock => ({ header: [buildCell("意味"), buildCell("例")], rows: [[buildCell("推量"), buildCell("It may rain.")]], type: "table" })

describe("hasRowHeaderColumn", () => {
  describe("正常系", () => {
    it("見出しの行の左上が空なら、左の列を行の見出しにする", () => {
      expect(hasRowHeaderColumn([buildCell(""), buildCell("能動態"), buildCell("受動態")])).toBe(true)
      expect(hasRowHeaderColumn([[], buildCell("能動態")])).toBe(true)
    })
  })

  describe("異常系", () => {
    it("左上に文字がある表と、1 列だけの表は列の見出しだけ", () => {
      expect(hasRowHeaderColumn([buildCell("形"), buildCell("意味")])).toBe(false)
      expect(hasRowHeaderColumn([buildCell("")])).toBe(false)
    })
  })
})

describe("buildGrammarTableLabel", () => {
  describe("正常系", () => {
    it("見出しの行の文字を・でつなぎ、空の見出しは飛ばす", () => {
      expect(buildGrammarTableLabel([buildCell(""), buildCell("能動態（する側が主語）"), buildCell("受動態（される側が主語）")], undefined)).toBe("表：能動態（する側が主語）・受動態（される側が主語）")
      expect(buildGrammarTableLabel([[{ bold: false, code: false, text: "形 " }, { bold: false, code: true, text: "be + 過去分詞" }], buildCell("意味")], undefined)).toBe("表：形 be + 過去分詞・意味")
    })

    it("表の前の見出しを先頭に足す", () => {
      expect(buildGrammarTableLabel([buildCell("意味"), buildCell("例"), buildCell("訳")], "may の 2 つの意味")).toBe("表：may の 2 つの意味・意味・例・訳")
    })
  })

  describe("異常系", () => {
    it("見出しがどれも空なら「表」だけにする", () => {
      expect(buildGrammarTableLabel([buildCell(""), buildCell(" ")], undefined)).toBe("表")
    })
  })
})

describe("listSectionHeadings", () => {
  describe("正常系", () => {
    it("ブロックごとに、いちばん近い前の見出しを h2 と h3 の区別なく返す", () => {
      const blocks = [
        buildHeading(2, "2 つの物差し"),
        buildHeading(3, "しなければならない ↔ してよい"),
        buildMeaningTable(),
        buildHeading(3, "確実 ↔ かもしれない"),
        buildMeaningTable(),
        buildHeading(2, "まとめ"),
        buildMeaningTable(),
      ]

      expect(listSectionHeadings(blocks)).toEqual([
        "2 つの物差し",
        "しなければならない ↔ してよい",
        "しなければならない ↔ してよい",
        "確実 ↔ かもしれない",
        "確実 ↔ かもしれない",
        "まとめ",
        "まとめ",
      ])
    })
  })

  describe("異常系", () => {
    it("最初の見出しより前のブロックは undefined", () => {
      expect(listSectionHeadings([buildMeaningTable(), buildHeading(2, "may の 2 つの意味")])).toEqual([undefined, "may の 2 つの意味"])
    })
  })
})
