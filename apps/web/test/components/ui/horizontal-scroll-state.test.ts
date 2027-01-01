import { resolveHorizontalScrollState } from "@/components/ui/horizontal-scroll-state"

describe("resolveHorizontalScrollState", () => {
  describe("正常系", () => {
    it("中身が枠より広く、左端にいるときは、動かせて右にだけ続きがある", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 0, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnLeft: false, hasMoreOnRight: true })
    })

    it("途中まで動かすと、左右の両方に続きがある", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 120, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnLeft: true, hasMoreOnRight: true })
    })

    it("右端まで動かすと、右の続きは無く左にだけ続きがある（1px 未満のずれも端とみなす）", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 180, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnLeft: true, hasMoreOnRight: false })
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 179.5, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnLeft: true, hasMoreOnRight: false })
      expect(resolveHorizontalScrollState({ clientWidth: 300, scrollLeft: 0.5, scrollWidth: 480 })).toEqual({ canScroll: true, hasMoreOnLeft: false, hasMoreOnRight: true })
    })

    it("左右の字の無い空きを渡すと、字が隠れるときは動かせ、空きより多く隠れた側だけ続きがある（空きだけが隠れた側は続きが無い）", () => {
      const blankEdges = { left: 8, right: 12 }

      expect(resolveHorizontalScrollState({ clientWidth: 322, scrollLeft: 0, scrollWidth: 360 }, blankEdges)).toEqual({ canScroll: true, hasMoreOnLeft: false, hasMoreOnRight: true })
      expect(resolveHorizontalScrollState({ clientWidth: 322, scrollLeft: 28, scrollWidth: 360 }, blankEdges)).toEqual({ canScroll: true, hasMoreOnLeft: true, hasMoreOnRight: false })
      expect(resolveHorizontalScrollState({ clientWidth: 322, scrollLeft: 9, scrollWidth: 360 }, blankEdges)).toEqual({ canScroll: true, hasMoreOnLeft: false, hasMoreOnRight: true })
    })

    it("左右の字の無い空きを渡すと、はみ出しが右の空きの中だけで、左端に置いたまま字が全部見えるときは、動かせず左右の続きも無い", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 322, scrollLeft: 0, scrollWidth: 332 }, { left: 8, right: 12 })).toEqual({ canScroll: false, hasMoreOnLeft: false, hasMoreOnRight: false })
      expect(resolveHorizontalScrollState({ clientWidth: 322, scrollLeft: 0, scrollWidth: 331 }, { left: 8, right: 8 })).toEqual({ canScroll: false, hasMoreOnLeft: false, hasMoreOnRight: false })
    })
  })

  describe("異常系", () => {
    it("中身が枠に収まるときは、動かせず左右の続きも無い", () => {
      expect(resolveHorizontalScrollState({ clientWidth: 560, scrollLeft: 0, scrollWidth: 560 })).toEqual({ canScroll: false, hasMoreOnLeft: false, hasMoreOnRight: false })
    })
  })
})
