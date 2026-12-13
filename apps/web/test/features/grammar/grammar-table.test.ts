import { hasRowHeaderColumn, resolveTableScrollState } from "@/features/grammar/grammar-table"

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

describe("resolveTableScrollState", () => {
  describe("正常系", () => {
    it("表が枠より広く、右に隠れた列があるときは、動かせて右に続きがある", () => {
      expect(resolveTableScrollState({ clientWidth: 300, scrollLeft: 0, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: true })
      expect(resolveTableScrollState({ clientWidth: 300, scrollLeft: 120, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: true })
    })

    it("右端まで動かすと、右の続きは無い（1px 未満のずれも右端とみなす）", () => {
      expect(resolveTableScrollState({ clientWidth: 300, scrollLeft: 180, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: false })
      expect(resolveTableScrollState({ clientWidth: 300, scrollLeft: 179.5, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: false })
    })
  })

  describe("異常系", () => {
    it("表が枠に収まるときは、動かせず右の続きも無い", () => {
      expect(resolveTableScrollState({ clientWidth: 560, scrollLeft: 0, scrollWidth: 560 })).toEqual({ canScroll: false, hasMoreOnRight: false })
    })
  })
})
