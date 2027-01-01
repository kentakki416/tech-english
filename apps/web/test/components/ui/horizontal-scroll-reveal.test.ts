import { resolveFocusRevealScrollDelta } from "@/components/ui/horizontal-scroll-reveal"

const FRAME_RECT = { left: 0, right: 300 }
const RING_STYLE = { outlineOffset: "2px", outlineStyle: "solid", outlineWidth: "2px" }

describe("resolveFocusRevealScrollDelta", () => {
  describe("正常系", () => {
    it("要素の輪が左の端の幅に掛かるときは、輪の左端が端の幅の内側の端にそろうまで左へ送る（負の量）", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 10, right: 70 }, targetStyle: RING_STYLE })).toBe(-19)
    })

    it("要素の輪が右の端の幅に掛かるときは、輪の右端が端の幅の内側の端にそろうまで右へ送る", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 230, right: 290 }, targetStyle: RING_STYLE })).toBe(19)
    })

    it("要素がほとんど枠の外にあるときも、輪まで全部見えるところまで送る", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: { left: 16, right: 672 }, targetRect: { left: -54, right: 20 }, targetStyle: RING_STYLE })).toBe(-99)
    })

    it("要素の位置が小数のときは、送った後に輪が端の幅に掛からないよう、送る量を送る向きに整数へ切り上げる", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 10.6, right: 70.6 }, targetStyle: RING_STYLE })).toBe(-19)
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 230.3, right: 290.3 }, targetStyle: RING_STYLE })).toBe(20)
    })

    it("輪まで端の幅の内側に全部入っているときは、送らない", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 29, right: 271 }, targetStyle: RING_STYLE })).toBe(0)
    })
  })

  describe("異常系", () => {
    it("輪が無いときは、要素の左右の端だけで決める", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 230, right: 290 }, targetStyle: { ...RING_STYLE, outlineStyle: "none" } })).toBe(15)
    })

    it("輪の太さを読めないときは、輪の幅を 0 とみなす", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 230, right: 290 }, targetStyle: { outlineOffset: "", outlineStyle: "", outlineWidth: "" } })).toBe(15)
    })

    it("要素が端の幅の内側より広いときは、左端をそろえる", () => {
      expect(resolveFocusRevealScrollDelta({ edgeInset: 25, frameRect: FRAME_RECT, targetRect: { left: 40, right: 340 }, targetStyle: RING_STYLE })).toBe(11)
    })
  })
})
