import { buildGrammarTableLabel, hasRowHeaderColumn } from "@/features/grammar/grammar-table"

/**
 * 文法の表のセル（太字でもコードでもない 1 つの文字の並び）を作る
 */
const buildCell = (text: string) => [{ bold: false, code: false, text }]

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
      expect(buildGrammarTableLabel([buildCell(""), buildCell("能動態（する側が主語）"), buildCell("受動態（される側が主語）")])).toBe("表：能動態（する側が主語）・受動態（される側が主語）")
      expect(buildGrammarTableLabel([[{ bold: false, code: false, text: "形 " }, { bold: false, code: true, text: "be + 過去分詞" }], buildCell("意味")])).toBe("表：形 be + 過去分詞・意味")
    })
  })

  describe("異常系", () => {
    it("見出しがどれも空なら「表」だけにする", () => {
      expect(buildGrammarTableLabel([buildCell(""), buildCell(" ")])).toBe("表")
    })
  })
})
