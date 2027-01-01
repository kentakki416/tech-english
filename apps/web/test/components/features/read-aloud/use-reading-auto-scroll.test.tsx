import { fireEvent, render, screen } from "@testing-library/react"
import { useRef } from "react"
import { createPortal } from "react-dom"

import { buildReadingWordAttributes } from "@/components/features/read-aloud/reading-word-attribute"
import { useReadingAutoScroll } from "@/components/features/read-aloud/use-reading-auto-scroll"

type Rect = { bottom: number, top: number }

/**
 * 段落の中の語の添字。0 は 1 行目、1 は 2 行目、2 と 3 は 3 行目、4 は 4 行目に置く
 */
const WORD_INDEXES = [0, 1, 2, 3, 4]

/**
 * 本文のスクロール領域の上端が 56px、段落の scroll-margin-top が 96px、行の高さが 30px、読み上げのバーの上端が 250px の配置。
 * 段落を送り終えると段落の上端は 152px（56 + 96）に来る。段落の文（text）は 4 行
 */
const SETTLED_RECTS: Record<string, Rect> = {
  "dock": { bottom: 298, top: 250 },
  "scrollport": { bottom: 375, top: 56 },
  "section": { bottom: 302, top: 152 },
  "text": { bottom: 272, top: 152 },
  "word-0": { bottom: 180, top: 152 },
  "word-1": { bottom: 210, top: 182 },
  "word-2": { bottom: 240, top: 212 },
  "word-3": { bottom: 240, top: 212 },
  "word-4": { bottom: 270, top: 242 },
}

/**
 * ページ全体がスクロールするときの配置。段落を送り終えると段落の上端は 96px（段落の scroll-margin-top）に来る。3 行目の語（word-2）の次の行はバーの上端を越える
 */
const PAGE_SCROLL_RECTS: Record<string, Rect> = {
  ...SETTLED_RECTS,
  "section": { bottom: 276, top: 96 },
  "text": { bottom: 276, top: 96 },
  "word-2": { bottom: 244, top: 216 },
}

/**
 * 本文のスクロール領域の見える高さ
 */
const SCROLLPORT_CLIENT_HEIGHT = 319

let rects: Record<string, Rect> = {}

/**
 * 語の行ごとの箱（getClientRects）。載っていない要素は箱を返さない（jsdom と同じ）
 */
let lineRects: Record<string, Rect[]> = {}

/**
 * 本文のスクロール領域の中身の高さ。SCROLLPORT_CLIENT_HEIGHT より大きければ縦にはみ出している
 */
let scrollportScrollHeight = 0

/**
 * jsdom は配置を計算しないので、getBoundingClientRect を data-testid ごとの rects の位置に差し替える
 */
const stubRects = () => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const rect = rects[this.getAttribute("data-testid") ?? ""] ?? { bottom: 0, top: 0 }
    return { ...rect, height: rect.bottom - rect.top, left: 0, right: 0, toJSON: () => rect, width: 0, x: 0, y: rect.top }
  })
}

/**
 * jsdom は行の箱を計算しないので、getClientRects を data-testid ごとの lineRects の箱に差し替える
 */
const stubLineRects = () => {
  vi.spyOn(Element.prototype, "getClientRects").mockImplementation(function (this: Element) {
    const boxes = (lineRects[this.getAttribute("data-testid") ?? ""] ?? []).map(rect => DOMRect.fromRect({ height: rect.bottom - rect.top, width: 0, x: 0, y: rect.top }))
    return Object.assign(boxes, { item: (index: number) => boxes[index] ?? null })
  })
}

/**
 * 単語のカードの語義の一覧の見える高さと中身の高さ。中身の方が高く、縦に送れる
 */
const WORD_CARD_MEANINGS_HEIGHTS = { clientHeight: 176, scrollHeight: 400 }

/**
 * ページの見える高さ
 */
const PAGE_CLIENT_HEIGHT = 667

/**
 * ページの中身の高さ。PAGE_CLIENT_HEIGHT より大きければページ全体が縦に送れる
 */
let pageScrollHeight = 0

/**
 * jsdom は大きさを計算しないので、本文のスクロール領域の scrollHeight・clientHeight を scrollportScrollHeight・SCROLLPORT_CLIENT_HEIGHT に、
 * 単語のカードの語義の一覧を WORD_CARD_MEANINGS_HEIGHTS に、ページを pageScrollHeight・PAGE_CLIENT_HEIGHT にする
 */
const stubScrollportHeights = () => {
  const page = document.scrollingElement ?? document.documentElement
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
    if (this === page) return pageScrollHeight
    const testId = this.getAttribute("data-testid")
    if (testId === "word-card-meanings") return WORD_CARD_MEANINGS_HEIGHTS.scrollHeight
    return testId === "scrollport" ? scrollportScrollHeight : 0
  })
  vi.spyOn(Element.prototype, "clientHeight", "get").mockImplementation(function (this: Element) {
    if (this === page) return PAGE_CLIENT_HEIGHT
    const testId = this.getAttribute("data-testid")
    if (testId === "word-card-meanings") return WORD_CARD_MEANINGS_HEIGHTS.clientHeight
    return testId === "scrollport" ? SCROLLPORT_CLIENT_HEIGHT : 0
  })
}

/**
 * rects の全部の要素を distance だけ上へずらす（送っている途中の位置にする）
 */
const shiftRects = (distance: number) => {
  rects = Object.fromEntries(Object.entries(rects).map(([key, rect]) => [
    key,
    key === "dock" || key === "scrollport" ? rect : { bottom: rect.bottom - distance, top: rect.top - distance },
  ]))
}

/**
 * jsdom は matchMedia を持たない。動きを減らす設定か（isReduced）を返す偽物に差し替える
 */
const stubMatchMedia = (isReduced: boolean) => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    addEventListener: vi.fn(),
    matches: query.includes("reduce") ? isReduced : false,
    removeEventListener: vi.fn(),
  }))
}

/**
 * 本文のスクロール領域に段落 2 つ（id が block-1・block-2）と読み上げのバーを置き、読み上げ中の語（block-1 の readingSegmentStart の添字の語）に印を付けて、追いかけのフックを使う。
 * isPageScroll なら、スクロール領域を作らずにページ全体をスクロールさせる。isWordCardOpen なら、縦に送れる語義の一覧を持つ単語のカードに見立てた要素を body に描く（PassageReader と同じく portal で描く）
 */
function ReadingHarness({ activeBlockIndex = 1, isPageScroll = false, isWordCardOpen = false, readingSegmentStart }: {
  activeBlockIndex?: number
  isPageScroll?: boolean
  isWordCardOpen?: boolean
  readingSegmentStart: number | null
}) {
  const dockRef = useRef<HTMLDivElement>(null)
  const { scrollHandlers } = useReadingAutoScroll({ activeBlockIndex, dockRef, isWordCardOpen, readingSegmentStart })
  return (
    <main data-testid="scrollport" style={isPageScroll ? undefined : { overflowY: "auto" }} {...scrollHandlers}>
      <section data-testid="section" id="block-1" style={{ scrollMarginTop: "96px" }}>
        <p data-testid="text" style={{ lineHeight: "30px" }}>
          {WORD_INDEXES.map(index => (
            <span key={index} data-testid={`word-${index}`} {...buildReadingWordAttributes(activeBlockIndex === 1 && readingSegmentStart === index)}>word</span>
          ))}
        </p>
      </section>
      <section data-testid="section-2" id="block-2" style={{ scrollMarginTop: "96px" }} />
      <div ref={dockRef} data-testid="dock" />
      {isWordCardOpen && createPortal(
        <div data-testid="word-card">
          <ol data-testid="word-card-meanings" style={{ overflowY: "auto" }}>
            <li data-testid="word-card-meaning">meaning</li>
          </ol>
        </div>,
        document.body,
      )}
    </main>
  )
}

describe("useReadingAutoScroll", () => {
  beforeEach(() => {
    rects = { ...SETTLED_RECTS }
    lineRects = {}
    scrollportScrollHeight = 1000
    pageScrollHeight = 0
    stubRects()
    stubLineRects()
    stubScrollportHeights()
    stubMatchMedia(false)
    // jsdom は scrollIntoView・scrollTo を持たない
    Element.prototype.scrollIntoView = vi.fn()
    Element.prototype.scrollTo = vi.fn()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("段落が変わると、段落の頭を上へ送る", () => {
      render(<ReadingHarness readingSegmentStart={null} />)

      expect(vi.mocked(Element.prototype.scrollIntoView).mock.calls).toEqual([[{ behavior: "smooth", block: "start" }]])
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([screen.getByTestId("section")])
      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("読み上げ中の語の次の行がバーの上端を越えるなら、語の行を段落の頭を送る位置まで送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
      expect(vi.mocked(Element.prototype.scrollTo).mock.contexts).toEqual([screen.getByTestId("scrollport")])
    })

    it("読み上げ中の語の次の行もバーの上に収まるなら送らない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={0} />)

      rerender(<ReadingHarness readingSegmentStart={1} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("語の行を送っている途中に同じ行の次の語へ進んでも、送り終えた後の位置で見て送り直さない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={2} />)
      shiftRects(5)

      rerender(<ReadingHarness readingSegmentStart={3} />)

      expect(Element.prototype.scrollTo).toHaveBeenCalledTimes(1)
    })

    it("ページ全体がスクロールするときは、画面の上端から段落の scroll-margin-top の所へ語の行を送る", () => {
      const { rerender } = render(<ReadingHarness isPageScroll readingSegmentStart={1} />)
      rects = { ...PAGE_SCROLL_RECTS }

      rerender(<ReadingHarness isPageScroll readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 120 }]])
      expect(vi.mocked(Element.prototype.scrollTo).mock.contexts).toEqual([document.scrollingElement ?? document.documentElement])
    })

    it("行末で 2 行に割れた語は、後ろの行で見て、後ろの行を段落の頭を送る位置まで送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100
      // 語の前半は 2 行目、後半は 3 行目にある
      rects = { ...SETTLED_RECTS, "word-2": { bottom: 240, top: 182 } }
      lineRects = { "word-2": [{ bottom: 210, top: 182 }, { bottom: 240, top: 212 }] }

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
    })

    it("段落の最後の行の語でも、語の行がバーに掛かるなら送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100

      rerender(<ReadingHarness readingSegmentStart={4} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 190 }]])
    })

    it("本文のスクロール領域が縦にはみ出していないときは、その外のページを送る", () => {
      scrollportScrollHeight = SCROLLPORT_CLIENT_HEIGHT
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      rects = { ...PAGE_SCROLL_RECTS }

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 120 }]])
      expect(vi.mocked(Element.prototype.scrollTo).mock.contexts).toEqual([document.scrollingElement ?? document.documentElement])
    })

    it("窓の大きさが変わった後の次の語は、最後に送った先が着く位置ではなく今の位置で見て、上に外れていれば語の行を段落の頭を送る位置まで送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={0} />)
      screen.getByTestId("scrollport").scrollTop = 500
      fireEvent(window, new Event("resize"))
      // 窓の大きさが変わった後に本文が動き、次の語が本文のスクロール領域の上端より上に外れる
      shiftRects(400)

      rerender(<ReadingHarness readingSegmentStart={1} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 130 }]])
    })

    it("一時停止中に端末を回して読み上げ中の語が段落の頭を送る位置より上に外れたら、次の語を待たずに語の行をその位置まで送る", () => {
      render(<ReadingHarness readingSegmentStart={0} />)
      screen.getByTestId("scrollport").scrollTop = 500
      // 本文の行が組み直され、語が本文のスクロール領域の上端より上に外れる。一時停止中なので読み上げ中の語は変わらない
      shiftRects(400)

      fireEvent(window, new Event("resize"))

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 100 }]])
    })

    it("動きを減らす設定では、語の行をすぐに送る", () => {
      stubMatchMedia(true)
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "auto", top: 60 }]])
    })

    it("単語のカードを開いている間は、読み上げ中の語の次の行がバーの上端を越えても送らない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={1} />)

      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={2} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("同じ段落のまま単語のカードを閉じたら、段落の頭へは戻さず、語の次の行がバーの上端を越えるなら語の行を送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={1} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={2} />)

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1)
      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
    })

    it("単語のカードを開いている間に段落が変わったら、閉じたときに新しい段落の頭を送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={null} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={null} />)
      rerender(<ReadingHarness activeBlockIndex={2} isWordCardOpen readingSegmentStart={null} />)
      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([screen.getByTestId("section")])

      rerender(<ReadingHarness activeBlockIndex={2} readingSegmentStart={null} />)

      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts).toEqual([screen.getByTestId("section"), screen.getByTestId("section-2")])
    })
  })

  describe("異常系", () => {
    it("段落の頭を送っている途中に 1 行目の語が読まれても、送り終えた後の位置で見て語の行を送らない", () => {
      // 段落の頭は 400px から 152px へ送っている途中で、1 行目の語はまだバーより下にある
      shiftRects(-248)

      render(<ReadingHarness readingSegmentStart={0} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("段落の頭を下へ戻している途中に語が上に外れて見えても、送り終えた後の位置で見て語の行を送らない", () => {
      // 段落の頭は -148px から 152px へ戻している途中で、1 行目の語はまだ本文の上端より上にある
      shiftRects(300)

      render(<ReadingHarness readingSegmentStart={0} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("窓の大きさが変わった後も、語の行が段落の頭を送る位置に一部でも掛かっているなら送らない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={0} />)
      fireEvent(window, new Event("resize"))
      // 2 行目の語（182〜210px）が 142〜170px に来て、上端だけが段落の頭を送る位置（152px）より上に出る
      shiftRects(40)

      rerender(<ReadingHarness readingSegmentStart={1} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("段落の最後の行の語では、次の行がバーの上端を越える位置でも送らない", () => {
      // 段落の文は 3 行で、3 行目の語（word-2）の次の行は無い
      rects = { ...SETTLED_RECTS, text: { bottom: 242, top: 152 } }
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("利用者が本文を送った後は、窓の大きさが変わって読み上げ中の語が上に外れても送らない", () => {
      render(<ReadingHarness readingSegmentStart={0} />)
      fireEvent.wheel(screen.getByTestId("scrollport"))
      shiftRects(400)

      fireEvent(window, new Event("resize"))

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("単語のカードを開いている間は、窓の大きさが変わって読み上げ中の語が上に外れても送らない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={0} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={0} />)
      screen.getByTestId("scrollport").scrollTop = 500
      shiftRects(400)

      fireEvent(window, new Event("resize"))

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("単語のカードを開いている間に窓の大きさが変わって読み上げ中の語が上に外れたら、閉じたときに今の位置で見て語の行を送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={0} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={0} />)
      screen.getByTestId("scrollport").scrollTop = 500
      shiftRects(400)
      fireEvent(window, new Event("resize"))

      rerender(<ReadingHarness readingSegmentStart={0} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 100 }]])
    })

    it("段落の頭を送っている途中に単語を押して送りが止まったら、カードを閉じたときに送った先に着いた後の位置ではなく今の位置で見て、語の次の行がバーの上端を越えるなら語の行を送る", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={null} />)
      // 段落の頭は送る先（152px）の 60px 下で止まった
      shiftRects(-60)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={null} />)
      rerender(<ReadingHarness isWordCardOpen readingSegmentStart={0} />)

      rerender(<ReadingHarness readingSegmentStart={0} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 60 }]])
    })

    it("単語のカードの語義の一覧をホイールで送っても追いかけを止めず、閉じた後も読み上げ中の語を追って送る", () => {
      const { rerender } = render(<ReadingHarness isWordCardOpen readingSegmentStart={1} />)
      fireEvent.wheel(screen.getByTestId("word-card-meaning"))
      rerender(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
    })

    it("単語のカードの語義の一覧そのもの（一覧の端）でホイールを回しても、追いかけを止めない", () => {
      const { rerender } = render(<ReadingHarness isWordCardOpen readingSegmentStart={1} />)
      fireEvent.wheel(screen.getByTestId("word-card-meanings"))
      rerender(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
    })

    it("本文のスクロール領域だけが送れる画面で、単語のカードの語義の一覧の外でホイールを回しても（本文もページも動かない）、追いかけを止めない", () => {
      const { rerender } = render(<ReadingHarness isWordCardOpen readingSegmentStart={1} />)
      fireEvent.wheel(screen.getByTestId("word-card"))
      rerender(<ReadingHarness readingSegmentStart={1} />)
      screen.getByTestId("scrollport").scrollTop = 100

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(vi.mocked(Element.prototype.scrollTo).mock.calls).toEqual([[{ behavior: "smooth", top: 160 }]])
    })

    it("ページ全体が送れる画面で、単語のカードの語義の一覧の外でホイールを回したら（ページへ伝わって本文が動く）、追いかけを止め、閉じた後も送らない", () => {
      pageScrollHeight = 2000
      const { rerender } = render(<ReadingHarness isPageScroll isWordCardOpen readingSegmentStart={1} />)
      fireEvent.wheel(screen.getByTestId("word-card"))
      rerender(<ReadingHarness isPageScroll readingSegmentStart={1} />)
      rects = { ...PAGE_SCROLL_RECTS }

      rerender(<ReadingHarness isPageScroll readingSegmentStart={2} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })

    it("利用者が本文を送った後は、読み上げ中の語がバーに近づいても送らない", () => {
      const { rerender } = render(<ReadingHarness readingSegmentStart={1} />)
      fireEvent.wheel(screen.getByTestId("scrollport"))

      rerender(<ReadingHarness readingSegmentStart={2} />)

      expect(Element.prototype.scrollTo).not.toHaveBeenCalled()
    })
  })
})
