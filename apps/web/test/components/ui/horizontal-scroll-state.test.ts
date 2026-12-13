import { resolveHorizontalScrollState } from "@/components/ui/horizontal-scroll-state"

describe("resolveHorizontalScrollState", () => {
  describe("正常系", () => {
    it("中身が枠より広く、右に隠れた中身があるときは、動かせて右に続きがある", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 0, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: true })
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 120, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: true })
    })

    it("右端まで動かすと、右の続きは無い（1px 未満のずれも右端とみなす）", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 180, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: false })
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 179.5, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnRight: false })
    })
  })

  describe("異常系", () => {
    it("中身が枠に収まるときは、動かせず右の続きも無い", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 560, scrollLeft: 0, scrollWidth: 560 })).toEqual({ canScroll: false, hasMoreOnRight: false })
    })
  })
})
