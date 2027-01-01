import { resolveHorizontalBlankEdges } from "@/components/ui/horizontal-scroll-blank-edges"

describe("resolveHorizontalBlankEdges", () => {
  describe("正常系", () => {
    it("中身の左端からいちばん左の字の箱まで、いちばん右の字の箱から中身の右端までを、左右の空きにする", () => {
      expect(resolveHorizontalBlankEdges({
        contentRect: { left: 20, right: 352 },
        textBoxRects: [{ left: 28, right: 90 }, { left: 104, right: 236.5 }, { left: 252, right: 340 }],
      })).toEqual({ left: 8, right: 12 })
    })

    it("中身が左に動いて枠の外に出ているときも、中身の端からの空きで測る", () => {
      expect(resolveHorizontalBlankEdges({
        contentRect: { left: 10, right: 342 },
        textBoxRects: [{ left: 18, right: 330 }],
      })).toEqual({ left: 8, right: 12 })
    })
  })

  describe("異常系", () => {
    it("字が無いときは、空きを 0 にする（中身の端まで何かがあるものとして扱う）", () => {
      expect(resolveHorizontalBlankEdges({ contentRect: { left: 20, right: 352 }, textBoxRects: [] })).toEqual({ left: 0, right: 0 })
    })

    it("字の箱が中身の外にはみ出しているときは、その側の空きを 0 にする", () => {
      expect(resolveHorizontalBlankEdges({ contentRect: { left: 20, right: 352 }, textBoxRects: [{ left: 16, right: 360 }] })).toEqual({ left: 0, right: 0 })
    })
  })
})
