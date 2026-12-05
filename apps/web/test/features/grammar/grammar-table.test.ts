import { hasRowHeaderColumn } from "@/features/grammar/grammar-table"

const cell = (text: string) => [{ bold: false, code: false, text }]

describe("hasRowHeaderColumn", () => {
  describe("正常系", () => {
    it("見出しの行の左上が空なら、左の列を行の見出しにする", () => {
      expect(hasRowHeaderColumn([cell(""), cell("能動態"), cell("受動態")])).toBe(true)
      expect(hasRowHeaderColumn([[], cell("能動態")])).toBe(true)
    })
  })

  describe("異常系", () => {
    it("左上に文字がある表と、1 列だけの表は列の見出しだけ", () => {
      expect(hasRowHeaderColumn([cell("形"), cell("意味")])).toBe(false)
      expect(hasRowHeaderColumn([cell("")])).toBe(false)
    })
  })
})
