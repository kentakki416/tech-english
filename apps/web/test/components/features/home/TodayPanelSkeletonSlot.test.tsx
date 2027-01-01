import { render, screen } from "@testing-library/react"

import { TodayPanelSkeletonSlot } from "@/components/features/home/TodayPanelSkeletonSlot"
import { PAGE_TRANSITION_TYPES } from "@/libs/page-transition"

afterEach(() => {
  delete document.documentElement.dataset.pageTransition
})

/**
 * 今日の記録の骨組みの代わりの印を置いた枠を描き、枠（印の親）を返す
 */
const renderSlot = () => {
  const view = render(<TodayPanelSkeletonSlot><p>今日の記録の骨組み</p></TodayPanelSkeletonSlot>)
  return { ...view, slot: screen.getByText("今日の記録の骨組み").parentElement }
}

describe("TodayPanelSkeletonSlot", () => {
  describe("正常系", () => {
    it.each([
      ["直接開いた頁（種類が付いていない）", undefined],
      ["マスから節へ進む行き来", PAGE_TRANSITION_TYPES.tileEnter],
    ])("%s では、どの幅でも今日の記録の骨組みを出す", (_, type) => {
      if (type) document.documentElement.dataset.pageTransition = type

      const { slot } = renderSlot()

      expect(slot?.className).toBe("contents")
    })

    it("「ボードに戻る」で開いたときは、1024px 未満で今日の記録の骨組みを出さない", () => {
      document.documentElement.dataset.pageTransition = PAGE_TRANSITION_TYPES.boardReturn

      const { slot } = renderSlot()

      expect(slot?.className).toBe("contents max-lg:hidden")
    })

    it("切り替えの動きの後に種類が外れても、骨組みを出した時の並びのまま描き直す", () => {
      document.documentElement.dataset.pageTransition = PAGE_TRANSITION_TYPES.boardReturn
      const { rerender } = renderSlot()

      delete document.documentElement.dataset.pageTransition
      rerender(<TodayPanelSkeletonSlot><p>今日の記録の骨組み</p></TodayPanelSkeletonSlot>)

      expect(screen.getByText("今日の記録の骨組み").parentElement?.className).toBe("contents max-lg:hidden")
    })
  })
})
