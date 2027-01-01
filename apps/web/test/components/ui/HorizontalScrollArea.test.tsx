import { act, render, screen } from "@testing-library/react"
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
 * 左右の位置から、getBoundingClientRect の返す形の箱を作る（高さは 32px に決める）
 */
const toRect = ({ left, right }: { left: number, right: number }) => ({ bottom: 32, height: 32, left, right, toJSON: () => ({}), top: 0, width: right - left, x: left, y: 0 })

/**
 * 月の見出しと同じく大きさの決まった包みの中に札を 1 つ入れた区画を描き、区画の枠と札の画面の左右の位置を決めた値にする（jsdom は位置を計算しない）。
 * フォーカスがキーボードで移ったか（:focus-visible）は focusVisible に、動きを減らす設定は reducedMotion にし、次の描画の前に呼ぶ関数はすぐに呼ぶ。
 * 枠を送った量は返す scrollBy で見る。返す moveChip で札の位置を替え、notifyChipResize で札の大きさが変わったことを知らせる
 */
const renderTagChipArea = ({ chip, focusVisible = true, frame, reducedMotion = false }: {
  chip: { left: number, right: number }
  focusVisible?: boolean
  frame: { left: number, right: number }
  reducedMotion?: boolean
}) => {
  const { notifyResize } = stubScrollAreaWidths({ clientWidth: frame.right - frame.left, scrollWidth: 730 })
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
      <span className="inline-block w-3">
        <button type="button">react</button>
      </span>
    </HorizontalScrollArea>,
  )
  const region = screen.getByRole("region", { name: "技術タグ" })
  vi.spyOn(region, "getBoundingClientRect").mockReturnValue(toRect(frame))
  // jsdom の要素は scrollBy を持たないので、描いた区画にだけ足す
  const scrollBy = vi.fn()
  region.scrollBy = scrollBy
  const chipButton = screen.getByRole("button", { name: "react" })
  const chipRect = vi.spyOn(chipButton, "getBoundingClientRect").mockReturnValue(toRect(chip))
  return {
    moveChip: (nextChip: { left: number, right: number }) => chipRect.mockReturnValue(toRect(nextChip)),
    notifyChipResize: () => notifyResize(chipButton),
    scrollBy,
  }
}

/**
 * 端の字の無い空きを除く区画（ignoreBlankEdges）に、幅 tableWidth の表を枠の左端から置いて描き、表を返す。枠の幅は 322px、表の字は左から 8px（セルの余白）、
 * 右から 12px（セルの余白と、列の幅が余った分）の空きを残して並ぶ（jsdom は位置を計算しないので、表と字の箱の位置を決めた値にする）
 */
const renderTableWithBlankEdges = (tableWidth: number) => {
  stubScrollAreaWidths({ clientWidth: 322, scrollWidth: tableWidth })
  vi.spyOn(HTMLTableElement.prototype, "getBoundingClientRect").mockReturnValue(toRect({ left: 0, right: tableWidth }))
  vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([toRect({ left: 8, right: tableWidth - 12 })] as unknown as DOMRectList)
  render(
    <HorizontalScrollArea ignoreBlankEdges ground="backdrop" label="表：型・意味">
      <table><tbody><tr><td>SV</td><td>ビルドが通る</td></tr></tbody></table>
    </HorizontalScrollArea>,
  )
  return screen.getByRole("table")
}

describe("HorizontalScrollArea", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    // 書体の読み込みを知らせるテストが足した document.fonts を消す（jsdom は持たない）
    Reflect.deleteProperty(document, "fonts")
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
      expect(region.classList).toContain("mask-r-from-[calc(100%-var(--edge-fade-width))]")
      expect(region.classList).not.toContain("mask-l-from-[calc(100%-var(--edge-fade-width))]")
      expect(container.querySelector("[aria-hidden]")).toBeNull()
    })

    it("ignoreBlankEdges なら、はみ出しが表の右の字の無い空き（セルの余白など）の中だけのときは、区画にせず、端を透かさず、枠を左端に戻し、はみ出した空きを枠で切って動かせないようにする", () => {
      const setScrollLeft = vi.spyOn(Element.prototype, "scrollLeft", "set")
      const table = renderTableWithBlankEdges(332)
      const frame = table.parentElement

      expect(setScrollLeft).toHaveBeenCalledWith(0)

      expect(screen.queryByRole("region")).toBeNull()
      expect(frame?.hasAttribute("tabindex")).toBe(false)
      expect(frame?.classList).not.toContain("mask-r-from-[calc(100%-var(--edge-fade-width))]")
      // jsdom はスタイルを計算しないので、枠が動かないことは、はみ出しを切るクラスで見る
      expect(frame?.classList).toContain("overflow-x-hidden")
    })

    it("ignoreBlankEdges なら、書体の読み込みが終わったときも、枠と表の幅が変わらなくても字の空きを測り直す", () => {
      const fontFaceSet = new EventTarget()
      Object.defineProperty(document, "fonts", { configurable: true, value: fontFaceSet })
      renderTableWithBlankEdges(332)
      vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([toRect({ left: 8, right: 328 })] as unknown as DOMRectList)

      act(() => {
        fontFaceSet.dispatchEvent(new Event("loadingdone"))
      })

      expect(screen.getByRole("region", { name: "表：型・意味" }).classList).toContain("overflow-x-auto")
    })

    it("ignoreBlankEdges なら、字を包むインラインの要素のうち、いちばん外の要素（コードの地）の箱で右の空きを測り、地が隠れるときは区画にして右の端を透かす", () => {
      stubScrollAreaWidths({ clientWidth: 322, scrollWidth: 332 })
      vi.spyOn(HTMLTableElement.prototype, "getBoundingClientRect").mockReturnValue(toRect({ left: 0, right: 332 }))
      vi.spyOn(Range.prototype, "getClientRects").mockReturnValue([toRect({ left: 8, right: 320 })] as unknown as DOMRectList)
      // 字の箱では右の空きが 12px でも、コードの地の右の余白 4px を含めると 8px になり、はみ出し 10px のうち 2px の地が隠れる
      vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
        if (this.tagName === "CODE") return [toRect({ left: 292, right: 324 })] as unknown as DOMRectList
        if (this.tagName === "SPAN") return [toRect({ left: 296, right: 320 })] as unknown as DOMRectList
        return [] as unknown as DOMRectList
      })

      render(
        <HorizontalScrollArea ignoreBlankEdges ground="backdrop" label="表：型・オプション">
          <table><tbody><tr><td>SV</td><td><code><span>--verbose</span></code></td></tr></tbody></table>
        </HorizontalScrollArea>,
      )

      const region = screen.getByRole("region", { name: "表：型・オプション" })
      expect(region.classList).toContain("mask-r-from-[calc(100%-var(--edge-fade-width))]")
      expect(region.classList).toContain("overflow-x-auto")
    })

    it("ignoreBlankEdges でも、はみ出しが右の字の無い空きより広く、字が隠れるときは、区画にして右の端を透かす", () => {
      const table = renderTableWithBlankEdges(360)
      const frame = table.parentElement

      expect(screen.getByRole("region", { name: "表：型・意味" })).toBe(frame)
      expect(frame?.getAttribute("tabindex")).toBe("0")
      expect(frame?.classList).toContain("mask-r-from-[calc(100%-var(--edge-fade-width))]")
      expect(frame?.classList).toContain("overflow-x-auto")
    })

    it("中の札に Tab で移ったとき、札が右の透かしに掛かっていれば、透かしの外（枠の端から 25px の内側）に全部入るまで枠をなめらかに送る", async () => {
      const user = userEvent.setup()
      const { scrollBy } = renderTagChipArea({ chip: { left: 280, right: 340 }, frame: { left: 0, right: 300 } })

      await user.tab()
      await user.tab()

      expect(scrollBy).toHaveBeenCalledExactlyOnceWith({ behavior: "smooth", left: 65 })
    })

    it("フォーカスのある札が大きさの決まった包みの中で広がって右の透かしに掛かったときも、札の大きさが変わった知らせで、透かしの外まで枠を送る", async () => {
      const user = userEvent.setup()
      const { moveChip, notifyChipResize, scrollBy } = renderTagChipArea({ chip: { left: 200, right: 260 }, frame: { left: 0, right: 300 } })

      await user.tab()
      await user.tab()
      expect(scrollBy).not.toHaveBeenCalled()
      moveChip({ left: 200, right: 290 })
      notifyChipResize()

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
