import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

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

/**
 * 技術タグの札を 1 つ入れた区画を描き、区画の枠と札の画面の左右の位置を決めた値にする（jsdom は位置を計算しない）。
 * フォーカスがキーボードで移ったか（:focus-visible）は focusVisible に、動きを減らす設定は reducedMotion にし、次の描画の前に呼ぶ関数はすぐに呼ぶ。
 * 枠を送った量は返す scrollBy で見る。返す moveChip で札の位置を替え、notifyContentResize で中身の大きさが変わったことを知らせる
 */
const renderTagChipArea = ({ chip, focusVisible = true, frame, reducedMotion = false }: {
  chip: { left: number, right: number }
  focusVisible?: boolean
  frame: { left: number, right: number }
  reducedMotion?: boolean
}) => {
  stubScrollAreaWidths({ clientWidth: frame.right - frame.left, scrollWidth: 730 })
  const resizeCallbacks: Array<() => void> = []
  vi.stubGlobal("ResizeObserver", class {
    private readonly _callback: () => void

    public constructor(callback: () => void) {
      this._callback = callback
    }

    public disconnect = vi.fn()

    /**
     * 本物と同じく、見張りを始めた知らせとして callback を 1 回呼び、notifyContentResize で呼ぶ callback に足す
     */
    public observe() {
      resizeCallbacks.push(this._callback)
      this._callback()
    }
  })
  // jsdom の :focus-visible は、同じファイルの前のテストの操作で答えが変わる
  const matches = Element.prototype.matches
  vi.spyOn(Element.prototype, "matches").mockImplementation(function (this: Element, selectors: string) {
    return selectors === ":focus-visible" ? focusVisible : matches.call(this, selectors)
  })
  vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: reducedMotion, media: query, removeEventListener: vi.fn() }))
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0)
    return 1
  })
  render(
    <HorizontalScrollArea ground="backdrop" label="技術タグ">
      <button type="button">react</button>
    </HorizontalScrollArea>,
  )
  const toRect = ({ left, right }: { left: number, right: number }) => ({ bottom: 32, height: 32, left, right, toJSON: () => ({}), top: 0, width: right - left, x: left, y: 0 })
  const region = screen.getByRole("region", { name: "技術タグ" })
  vi.spyOn(region, "getBoundingClientRect").mockReturnValue(toRect(frame))
  // jsdom の要素は scrollBy を持たないので、描いた区画にだけ足す
  const scrollBy = vi.fn()
  region.scrollBy = scrollBy
  const chipRect = vi.spyOn(screen.getByRole("button", { name: "react" }), "getBoundingClientRect").mockReturnValue(toRect(chip))
  return {
    moveChip: (nextChip: { left: number, right: number }) => chipRect.mockReturnValue(toRect(nextChip)),
    notifyContentResize: () => resizeCallbacks.forEach(callback => callback()),
    scrollBy,
  }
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

    it("ground が backdrop なら、端に地の色を重ねず、右に隠れた中身のある端の中身を透かす", () => {
      stubScrollAreaWidths({ clientWidth: 296, scrollWidth: 730 })

      const { container } = render(
        <HorizontalScrollArea ground="backdrop" label="技術タグ">
          <div>札の列</div>
        </HorizontalScrollArea>,
      )

      const region = screen.getByRole("region", { name: "技術タグ" })
      expect(region.classList).toContain("mask-r-from-[calc(100%-24px)]")
      expect(region.classList).not.toContain("mask-l-from-[calc(100%-24px)]")
      expect(container.querySelector("[aria-hidden]")).toBeNull()
    })

    it("中の札に Tab で移ったとき、札が右の透かしに掛かっていれば、透かしの外（枠の端から 25px の内側）に全部入るまで枠をなめらかに送る", async () => {
      const user = userEvent.setup()
      const { scrollBy } = renderTagChipArea({ chip: { left: 280, right: 340 }, frame: { left: 0, right: 300 } })

      await user.tab()
      await user.tab()

      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", left: 65 })
    })

    it("フォーカスのある札が広がって右の透かしに掛かったときも、中身の大きさが変わった知らせで、透かしの外まで枠を送る", async () => {
      const user = userEvent.setup()
      const { moveChip, notifyContentResize, scrollBy } = renderTagChipArea({ chip: { left: 200, right: 260 }, frame: { left: 0, right: 300 } })

      await user.tab()
      await user.tab()
      expect(scrollBy).not.toHaveBeenCalled()
      moveChip({ left: 200, right: 290 })
      notifyContentResize()

      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", left: 15 })
    })

    it("中の札に Tab で移ったとき、札が左の透かしに掛かっていれば、左へ送る。動きを減らす設定ではすぐに送る", async () => {
      const user = userEvent.setup()
      const { scrollBy } = renderTagChipArea({ chip: { left: -56, right: 4 }, frame: { left: 0, right: 300 }, reducedMotion: true })

      await user.tab()
      await user.tab()

      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", left: -81 })
    })
  })

  describe("異常系", () => {
    it("中身が枠に収まるときは区画にせず、Tab で移れない", () => {
      renderWithWidths({ clientWidth: 560, scrollWidth: 560 })

      expect(screen.queryByRole("region")).toBeNull()
      expect(screen.getByRole("table").parentElement?.hasAttribute("tabindex")).toBe(false)
    })

    it("区画そのものに Tab で移ったときは、枠を送らない", async () => {
      const user = userEvent.setup()
      const { scrollBy } = renderTagChipArea({ chip: { left: 280, right: 340 }, frame: { left: 0, right: 300 } })

      await user.tab()

      expect(screen.getByRole("region", { name: "技術タグ" })).toBe(document.activeElement)
      expect(scrollBy).not.toHaveBeenCalled()
    })

    it("札をマウスで押したときのように、キーボードでないフォーカスでは、押している間に下の札が替わらないよう、枠を送らない", async () => {
      const user = userEvent.setup()
      const { scrollBy } = renderTagChipArea({ chip: { left: 280, right: 340 }, focusVisible: false, frame: { left: 0, right: 300 } })

      await user.click(screen.getByRole("button", { name: "react" }))

      expect(screen.getByRole("button", { name: "react" })).toBe(document.activeElement)
      expect(scrollBy).not.toHaveBeenCalled()
    })
  })
})
