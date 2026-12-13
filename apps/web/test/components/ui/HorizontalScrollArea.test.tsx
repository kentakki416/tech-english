import { render, screen } from "@testing-library/react"

import { HorizontalScrollArea } from "@/components/ui/HorizontalScrollArea"

/**
 * jsdom は大きさを計算しないので、枠の幅と中身の幅を決めた値にしてから表を包んで描く
 */
const renderWithWidths = ({ clientWidth, scrollWidth }: { clientWidth: number, scrollWidth: number }) => {
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(clientWidth)
  vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth)
  return render(
    <HorizontalScrollArea ground="paper" label="表：能動態・受動態">
      <table><tbody><tr><td>be + 過去分詞</td></tr></tbody></table>
    </HorizontalScrollArea>,
  )
}

describe("HorizontalScrollArea", () => {
  beforeEach(() => {
    /**
     * 本物と同じく、observe した直後に 1 回知らせる
     */
    vi.stubGlobal("ResizeObserver", class {
      private readonly _callback: () => void

      public constructor(callback: () => void) {
        this._callback = callback
      }

      public disconnect = vi.fn()

      public observe() {
        this._callback()
      }
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("中身が枠より広いときは、label を名前にした区画にして Tab で移れるようにする（矢印キーで横に動かせる）", () => {
      renderWithWidths({ clientWidth: 300, scrollWidth: 480 })

      expect(screen.getByRole("region", { name: "表：能動態・受動態" }).getAttribute("tabindex")).toBe("0")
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
