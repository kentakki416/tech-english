import { render, screen } from "@testing-library/react"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"

import { stubScrollAreaWidths } from "../../helpers/stub-scroll-area-widths"

/**
 * 枠の幅と中身の幅を決めた値にしてから、表を包んで描く
 */
const renderWithWidths = (widths: { clientWidth: number, scrollWidth: number }) => {
  stubScrollAreaWidths(widths)
  return render(
    <HorizontalScrollArea ground="paper" label="表：能動態・受動態">
      <table><tbody><tr><td>be + 過去分詞</td></tr></tbody></table>
    </HorizontalScrollArea>,
  )
}

describe("HorizontalScrollArea", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("中身が枠より広いときは、label を名前にした区画にして Tab で移れるようにする（矢印キーで横に動かせる）", () => {
      renderWithWidths({ clientWidth: 300, scrollWidth: 480 })

      expect(screen.getByRole("region", { name: "表：能動態・受動態" }).getAttribute("tabindex")).toBe("0")
    })

    it("startAtEnd なら、最初に右端まで動かしておく", () => {
      stubScrollAreaWidths({ clientWidth: 300, scrollWidth: 480 })
      const setScrollLeft = vi.spyOn(Element.prototype, "scrollLeft", "set")

      render(
        <HorizontalScrollArea startAtEnd ground="canvas" label="1 年の学習カレンダー">
          <div>週の列</div>
        </HorizontalScrollArea>,
      )

      expect(setScrollLeft).toHaveBeenCalledWith(480)
    })
  })

  describe("異常系", () => {
    it("中身が枠に収まるときは区画にせず、Tab で移れない", () => {
      renderWithWidths({ clientWidth: 560, scrollWidth: 560 })

      expect(screen.queryByRole("region")).toBeNull()
      expect(screen.getByRole("table").parentElement?.hasAttribute("tabindex")).toBe(false)
    })
  })
})
