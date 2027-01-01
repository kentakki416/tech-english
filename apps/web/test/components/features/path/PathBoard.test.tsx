import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { type ComponentProps, type ReactNode, useLayoutEffect } from "react"
import { renderToString } from "react-dom/server"

import { PathBoard } from "@/components/features/path/PathBoard"
import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"
import { bottomNoticeStore } from "@/libs/bottom-notice"

import { notifyVisibleRatios, stubIntersectionObserver } from "../../../helpers/fake-intersection-observer"

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }))

vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

/**
 * 受動態の章の 1 マスを作る。key が test なら章末テスト、practice なら解く節、それ以外は読む節のマスにし、完了なら終えた日時を入れる
 */
const buildTile = (key: string, state: LearningPathTile["state"], title: string): LearningPathTile => ({
  completed_at: state === "completed" ? "2026-12-04T03:00:00.000Z" : null,
  key: `passive-voice.${key}`,
  kind: key === "test" ? "grammar_test" : "grammar_section",
  minutes: 9,
  state,
  target: key === "test"
    ? { chapter_key: "passive-voice", type: "grammar_test" }
    : { section_key: `passive-voice.${key}`, section_type: key === "practice" ? "practice" : "read", type: "grammar_section" },
  title,
})

/**
 * 受動態の章のユニット（読む節 3 つ・練習・章末テストの 5 マス）を、マスの状態を順に並べて作る
 */
const buildUnit = (states: LearningPathTile["state"][]): LearningPathUnit => {
  const tiles = [
    buildTile("basics", states[0], "受動態の基本"),
    buildTile("tenses-and-modals", states[1], "時制と助動詞"),
    buildTile("by-and-phrases", states[2], "by と決まった言い回し"),
    buildTile("practice", states[3], "練習"),
    buildTile("test", states[4], "章末テスト：受動態"),
  ]
  return {
    chapter_key: "passive-voice",
    completed_tile_count: tiles.filter(tile => tile.state === "completed").length,
    description: "`is called` のように、される側を主語にする文",
    is_completed: tiles.every(tile => tile.state === "completed"),
    key: "passive-voice",
    order: 1,
    tiles,
    title: "受動態",
  }
}

const ACTION = { caption: "by と決まった言い回し（約 9 分）", heading: "今日の 1 マスを進めましょう", href: "/grammar/passive-voice/by-and-phrases", label: "続きから" }

/**
 * 受動態のユニットの 3 マス目が現在地で、演出待ちの無いボードを描く。overrides で props を差し替える
 */
const renderBoard = (overrides: Partial<ComponentProps<typeof PathBoard>> = {}) => render(
  <PathBoard
    currentTileKey="passive-voice.by-and-phrases"
    isCompleted={false}
    lumiPose="idle"
    pendingCelebrationTileKeys={[]}
    primaryAction={ACTION}
    units={[buildUnit(["completed", "completed", "current", "upcoming", "upcoming"])]}
    acknowledgeAction={vi.fn()}
    {...overrides}
  />,
)

/**
 * 中身（children）の layout effect の後、ブラウザが描く前に onLayout を 1 回呼ぶ
 */
function LayoutProbe({ children, onLayout }: { children: ReactNode, onLayout: () => void }) {
  useLayoutEffect(() => {
    onLayout()
  }, [onLayout])
  return <>{children}</>
}

describe("PathBoard", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class {
      public disconnect = vi.fn()
      public observe = vi.fn()
    })
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe("正常系", () => {
    it("完了と現在地のマスはリンクで、読み上げのラベルに番号・種類・名前・状態・時間を入れる", () => {
      renderBoard()

      expect(screen.getByRole("link", { name: "ユニット 1 マス 1 読む節 受動態の基本 完了 約 9 分" }).getAttribute("href")).toBe("/grammar/passive-voice/basics")
      expect(screen.getByRole("link", { name: "ユニット 1 マス 3 読む節 by と決まった言い回し 現在地 約 9 分" }).getAttribute("href")).toBe("/grammar/passive-voice/by-and-phrases")
      expect(screen.getByRole("button", { name: "ユニット 1 マス 4 解く節 練習 未到達 約 9 分" })).toBeTruthy()
    })

    it("次の 1 マスのカードは見出しを名前にした区画で、主要ボタンを 1 つだけ持ち、マスのリンクより後に読む", () => {
      renderBoard()

      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      expect(within(card).getByText("3 / 5 マス目")).toBeTruthy()
      expect(card.hasAttribute("inert")).toBe(false)
      expect(within(card).getAllByRole("link")).toHaveLength(1)
      expect(within(card).getByRole("link", { name: "続きから" }).getAttribute("href")).toBe("/grammar/passive-voice/by-and-phrases")
      const links = screen.getAllByRole("link")
      expect(links.indexOf(screen.getByRole("link", { name: "続きから" }))).toBeGreaterThan(links.indexOf(screen.getByRole("link", { name: /現在地/ })))
    })

    it("ユニットの見出しに、進み具合と章のトップへの文法ガイドを出す", () => {
      renderBoard()

      expect(screen.getByRole("heading", { level: 3, name: "受動態" })).toBeTruthy()
      expect(screen.getByRole("progressbar", { name: "ユニット 1 の進み具合" }).getAttribute("aria-valuenow")).toBe("40")
      expect(screen.getByRole("link", { name: "受動態の文法ガイド" }).getAttribute("href")).toBe("/grammar/passive-voice")
    })

    it("未到達のマスを押すと、開く条件を読み上げ、2.5 秒で消す（画面は移らない）", () => {
      vi.useFakeTimers()
      renderBoard()

      fireEvent.click(screen.getByRole("button", { name: /マス 4/ }))
      expect(screen.getByRole("status").textContent).toBe("「練習」は前のマスを終えると開きます")

      act(() => {
        vi.advanceTimersByTime(2500)
      })
      expect(screen.getByRole("status").textContent).toBe("")
    })

    it("キーボードで現在地のマスに移れる（未到達のマスも Tab で選べ、押すと理由を出す）", async () => {
      const user = userEvent.setup()
      renderBoard()

      await user.tab()
      await user.tab()
      await user.tab()
      await user.tab()
      expect(document.activeElement).toBe(screen.getByRole("link", { name: /マス 3 .* 現在地/ }))
      await user.tab()
      await user.keyboard("{Enter}")
      expect(screen.getByRole("status").textContent).toBe("「練習」は前のマスを終えると開きます")
    })

    it("全部の章を終えたときは、最後のマスにカードを付けて完了した章を出し、ボードの下に次の章を準備していることを出す", () => {
      renderBoard({
        currentTileKey: null,
        isCompleted: true,
        primaryAction: { caption: "", heading: "見える章をすべて終えました", href: "/passages", label: "読みたい記事を選ぶ" },
        units: [buildUnit(["completed", "completed", "completed", "completed", "completed"])],
      })

      const card = screen.getByRole("region", { name: "見える章をすべて終えました" })
      expect(within(card).getByText("1 章まで完了")).toBeTruthy()
      expect(within(card).getByRole("link", { name: "読みたい記事を選ぶ" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByText("次の章を準備しています")).toBeTruthy()
    })

    it("演出待ちのマスは「まだ」に巻き戻して描き始め、次の 1 マスのカードは api の現在地に出す", () => {
      vi.useFakeTimers()
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: false, media: query, removeEventListener: vi.fn() }))
      const { unmount } = renderBoard({ pendingCelebrationTileKeys: ["passive-voice.tenses-and-modals"] })

      expect(screen.getByRole("link", { name: "ユニット 1 マス 2 読む節 時制と助動詞 現在地 約 9 分" })).toBeTruthy()
      expect(screen.getByRole("button", { name: "ユニット 1 マス 3 読む節 by と決まった言い回し 未到達 約 9 分" })).toBeTruthy()
      expect(screen.getByRole("progressbar", { name: "ユニット 1 の進み具合" }).getAttribute("aria-valuenow")).toBe("20")
      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      expect(within(card).getByText("3 / 5 マス目")).toBeTruthy()
      unmount()
    })

    it("ルミの立つマスの下の床に、ルミの足元（横はルミの層と同じ位置、縦は 10px 手前）を中心にした光の輪を 1 つ出し、マスより先に描く", () => {
      renderBoard()

      const glows = document.querySelectorAll<HTMLElement>("[data-lumi-part='glow']")
      const lumiLayer = document.querySelector<HTMLElement>("[data-lumi-part='layer']")
      const currentTile = document.querySelector("[data-tile-key='passive-voice.by-and-phrases']")
      expect(glows).toHaveLength(1)
      expect(Number.parseFloat(glows[0].style.top)).toBe(Number.parseFloat(lumiLayer?.style.top ?? "") + 10)
      expect(glows[0].style.left).toBe(lumiLayer?.style.left)
      expect(currentTile?.parentElement?.contains(glows[0])).toBe(true)
      expect(glows[0].compareDocumentPosition(currentTile as Node) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it("全部の章を終えたときも、最後のマスに立つルミの足元に光の輪を出す", () => {
      renderBoard({
        currentTileKey: null,
        isCompleted: true,
        units: [buildUnit(["completed", "completed", "completed", "completed", "completed"])],
      })

      const glow = document.querySelector("[data-lumi-part='glow']")
      expect(document.querySelector("[data-tile-key='passive-voice.test']")?.parentElement?.contains(glow)).toBe(true)
    })

    it("カードの下の段を渡すと、カードの中に出す", () => {
      renderBoard({ cardFooter: <section aria-label="挑戦中の読解">知らせ</section> })

      expect(within(screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })).getByRole("region", { name: "挑戦中の読解" })).toBeTruthy()
    })

    describe("鍵のマス", () => {
      beforeEach(() => {
        stubIntersectionObserver()
        vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
        trackEvent.mockReset()
      })

      afterEach(() => {
        vi.restoreAllMocks()
      })

      /**
       * 受動態のユニットを、キーとユニットの番号を替えた別の章のユニットにする
       */
      const relabelUnit = (unit: LearningPathUnit, key: string, order: number): LearningPathUnit => ({
        ...unit,
        chapter_key: key,
        key,
        order,
        tiles: unit.tiles.map(tile => ({
          ...tile,
          key: tile.key.replace("passive-voice", key),
          target: tile.target.type === "grammar_section"
            ? { ...tile.target, section_key: tile.target.section_key.replace("passive-voice", key) }
            : { ...tile.target, chapter_key: key },
        })),
      })

      /**
       * 2 つ目の章が鍵で、3 つ目の章の 1 マス目が現在地のボードを描き、鍵の章の 1 マス目のボタンを返す
       */
      const renderLockedBoard = () => {
        renderBoard({
          currentTileKey: "relative.basics",
          units: [
            buildUnit(["completed", "completed", "completed", "completed", "completed"]),
            relabelUnit(buildUnit(["locked", "locked", "locked", "locked", "locked"]), "locked-chapter", 2),
            relabelUnit(buildUnit(["current", "upcoming", "upcoming", "upcoming", "upcoming"]), "relative", 3),
          ],
        })
        return screen.getByRole("button", { name: /ユニット 2 マス 1 .* 鍵/ })
      }

      it("鍵のマスを押すと、閉じるまで解説へのリンクと Pro の案内のカードを出す（画面は移らない）", () => {
        const lockedTile = renderLockedBoard()

        fireEvent.click(lockedTile)

        const card = screen.getByRole("region", { name: "鍵のマス" })
        expect(within(card).getByText("解説は Free でも読めます")).toBeTruthy()
        expect(within(card).getByText("Pro なら、この章の確認問題と章末テストを解けます")).toBeTruthy()
        expect(within(card).getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
          ["解説を読む", "/grammar/locked-chapter/basics"],
          ["Pro プランを見る", "/settings/plan?from=locked_chapter"],
        ])
      })

      it("カードの Pro の案内が画面の外にある間は upsell_impression を送らず、半分以上が 1 秒以上画面に入ったら 1 回だけ送る", () => {
        vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
        fireEvent.click(renderLockedBoard())

        notifyVisibleRatios(0)
        act(() => vi.advanceTimersByTime(5000))
        expect(trackEvent).not.toHaveBeenCalled()

        notifyVisibleRatios(0.5)
        act(() => vi.advanceTimersByTime(1000))
        notifyVisibleRatios(0)
        notifyVisibleRatios(1)
        act(() => vi.advanceTimersByTime(5000))

        expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_impression", properties: { feature: "grammar_chapter_locked", surface: "locked_chapter" } }]])
      })

      it.each([
        ["閉じるボタン", () => fireEvent.click(within(screen.getByRole("region", { name: "鍵のマス" })).getByRole("button", { name: "閉じる" }))],
        ["Esc", () => fireEvent.keyDown(window, { key: "Escape" })],
      ])("開くとカードにフォーカスを移し、%sで閉じると開いたマスへフォーカスを戻す", (_label, close) => {
        const lockedTile = renderLockedBoard()
        lockedTile.focus()

        fireEvent.click(lockedTile)
        expect(document.activeElement).toBe(screen.getByRole("region", { name: "鍵のマス" }))
        close()

        expect(screen.queryByRole("region", { name: "鍵のマス" })).toBeNull()
        expect(document.activeElement).toBe(lockedTile)
      })

      it("後ろの章が鍵のまま全部終えたら、カードを鍵でない最後のマスに付け、残りの章の問題は Pro で解けると出す", () => {
        renderBoard({
          currentTileKey: null,
          isCompleted: true,
          primaryAction: { caption: "", heading: "見える章をすべて終えました", href: "/passages", label: "読みたい記事を選ぶ" },
          units: [
            buildUnit(["completed", "completed", "completed", "completed", "completed"]),
            relabelUnit(buildUnit(["locked", "locked", "locked", "locked", "locked"]), "locked-chapter", 2),
          ],
        })

        const card = screen.getByRole("region", { name: "見える章をすべて終えました" })
        expect(within(card).getByText("1 章まで完了")).toBeTruthy()
        expect(screen.getByText("残りの章の問題は Pro で解けます")).toBeTruthy()
        expect(screen.queryByText("次の章を準備しています")).toBeNull()
      })
    })
  })

  describe("開いたときに現在地へ送る", () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it("現在地のマスへは、画面に描く前（外側の部品の layout effect より前）に送る", () => {
      vi.stubGlobal("innerHeight", 667)
      const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
      // どの要素も画面の下（900〜960px）にあるとし、開いたときに送る位置ができるようにする
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({ bottom: 960, height: 60, left: 0, right: 80, top: 900, width: 80, x: 0, y: 900, toJSON: () => ({}) })
      const scrollCounts: number[] = []

      render(
        <LayoutProbe onLayout={() => scrollCounts.push(scrollTo.mock.calls.length)}>
          <PathBoard
            acknowledgeAction={vi.fn()}
            currentTileKey="passive-voice.by-and-phrases"
            isCompleted={false}
            lumiPose="idle"
            pendingCelebrationTileKeys={[]}
            primaryAction={ACTION}
            units={[buildUnit(["completed", "completed", "current", "upcoming", "upcoming"])]}
          />
        </LayoutProbe>,
      )

      expect(scrollCounts).toEqual([1])
    })
  })

  describe("動きを減らす設定で、低い画面で演出待ちの最初の跳びを見せる", () => {
    /**
     * 要素のページの上からの縦の範囲。320×568 の画面に近い並びで、跳ぶ元のマスから次の 1 マスのカードの主要ボタンまでが、
     * 上のバーと縮めた帯（scroll-margin-top 116px）と下のタブ（scroll-margin-bottom 61px）の間に入らない
     */
    const PAGE_SPANS: [selector: string, span: { bottom: number, top: number }][] = [
      ["[data-unit-key] header", { bottom: 500, top: 300 }],
      ["[data-lumi-part='mover']", { bottom: 1038, top: 954 }],
      ["[data-tile-key='passive-voice.by-and-phrases']", { bottom: 1080, top: 1000 }],
      ["[data-tile-key='passive-voice.practice']", { bottom: 1205, top: 1125 }],
      ["[data-next-card-side]", { bottom: 1500, top: 1220 }],
      ["[data-next-card-action]", { bottom: 1470, top: 1420 }],
    ]

    // jsdom に Web Animations が無いので、すぐ終わる動きに差し替え、動きを減らす設定の流れ（ルミが消えて次に現れる）で進める
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] })
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: query === "(prefers-reduced-motion: reduce)", media: query, removeEventListener: vi.fn() }))
      Object.defineProperty(Element.prototype, "animate", { configurable: true, value: () => ({ cancel: vi.fn(), finish: vi.fn(), finished: Promise.resolve() }) })
      Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] })
      Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 3000 })
      vi.stubGlobal("innerHeight", 568)
      vi.stubGlobal("scrollY", 0)
      vi.stubGlobal("getComputedStyle", () => ({ lineHeight: "normal", scrollMarginBottom: "61px", scrollMarginTop: "116px", top: "0px" }))
      vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        const span = PAGE_SPANS.find(([selector]) => this.matches(selector))?.[1] ?? { bottom: window.scrollY, top: window.scrollY }
        const top = span.top - window.scrollY
        const bottom = span.bottom - window.scrollY
        return { bottom, height: bottom - top, left: 0, right: 320, top, width: 320, x: 0, y: top, toJSON: () => ({}) }
      })
    })

    afterEach(() => {
      vi.restoreAllMocks()
      Reflect.deleteProperty(Element.prototype, "animate")
      Reflect.deleteProperty(Element.prototype, "getAnimations")
      Reflect.deleteProperty(document.documentElement, "scrollHeight")
      Reflect.deleteProperty(document.documentElement, "getAnimations")
    })

    /**
     * window.scrollTo を、送った位置を window.scrollY に入れるだけの関数に差し替えて返す
     */
    const mockScrollTo = () => vi.spyOn(window, "scrollTo").mockImplementation(((options: ScrollToOptions) => {
      vi.stubGlobal("scrollY", options.top)
    }) as typeof window.scrollTo)

    /**
     * 受動態のユニットの 3 マス目を終え、ルミが 3 マス目から 4 マス目（次の 1 マスのカードのマス）へ跳ぶのを待つボードを、LayoutProbe の中に描く
     */
    const renderPendingJump = (onLayout: () => void = () => undefined) => render(
      <LayoutProbe onLayout={onLayout}>
        <PathBoard
          acknowledgeAction={vi.fn().mockResolvedValue({ status: "failed" })}
          currentTileKey="passive-voice.practice"
          isCompleted={false}
          lumiPose="idle"
          pendingCelebrationTileKeys={["passive-voice.by-and-phrases"]}
          primaryAction={ACTION}
          units={[buildUnit(["completed", "completed", "completed", "current", "upcoming"])]}
        />
      </LayoutProbe>,
    )

    it("現在地へ送った位置で最初の跳びが画面に入らないときは、描く前に跳ぶところを見せる位置へ送り、跳ぶ前には送り直さない", async () => {
      const scrollTo = mockScrollTo()
      const scrollTopsBeforePaint: (number | undefined)[] = []

      renderPendingJump(() => scrollTopsBeforePaint.push(...scrollTo.mock.calls.map(([options]) => (options as ScrollToOptions).top)))

      // 979 はカードの主要ボタンを下のタブの上に出す位置、791 は跳ぶ元のマスと着くマスを上の帯と下のタブの間の真ん中に置く位置
      expect(scrollTopsBeforePaint).toEqual([979, 791])
      await act(async () => vi.advanceTimersByTimeAsync(899))
      expect(scrollTo).toHaveBeenCalledTimes(2)
    })

    it("跳ぶところを見せる位置でカードの主要ボタンが画面に入らない間は、ルミが着地してもカードを出さず、カードを見せる位置へ戻してから出す", async () => {
      const scrollTo = mockScrollTo()
      renderPendingJump()
      const card = document.querySelector("[data-next-card-side]")

      // 300ms で跳び（動きを減らす設定ではすぐに着地し）、600ms 止めてから戻す
      await act(async () => vi.advanceTimersByTimeAsync(899))
      expect(card?.hasAttribute("inert")).toBe(true)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", top: 979 })
      expect(card?.hasAttribute("inert")).toBe(false)
    })

    it("跳ぶところを見せる位置からカードを見せる位置へ戻す前に演出を始めて 1 秒経っても、戻し終えるまでカードを出さない", async () => {
      const scrollTo = mockScrollTo()
      const pageTransitionFinished = new Promise<void>(resolve => window.setTimeout(resolve, 200))
      // 頁の切り替えの動きが 200ms 続き、600ms 止めてから戻すのが 1 秒を過ぎる
      Object.defineProperty(document.documentElement, "getAnimations", { configurable: true, value: () => [{ effect: { pseudoElement: "::view-transition-new(root)" }, finished: pageTransitionFinished }] })
      renderPendingJump()
      const card = document.querySelector("[data-next-card-side]")

      await act(async () => vi.advanceTimersByTimeAsync(1099))
      expect(card?.hasAttribute("inert")).toBe(true)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", top: 979 })
      expect(card?.hasAttribute("inert")).toBe(false)
    })

    it("ホームを直接開いた（サーバーで描いた頁をハイドレートした）ときも、跳ぶところを見せる位置でカードの主要ボタンが画面に入らなければ、カードを見せる位置へ戻すまでカードを隠す", async () => {
      mockScrollTo()
      const serverBoard = (
        <PathBoard
          acknowledgeAction={vi.fn().mockResolvedValue({ status: "failed" })}
          currentTileKey="passive-voice.practice"
          isCompleted={false}
          lumiPose="idle"
          pendingCelebrationTileKeys={["passive-voice.by-and-phrases"]}
          primaryAction={ACTION}
          units={[buildUnit(["completed", "completed", "completed", "current", "upcoming"])]}
        />
      )
      const container = document.createElement("div")
      container.innerHTML = renderToString(serverBoard)
      document.body.append(container)

      render(serverBoard, { container, hydrate: true })
      const card = document.querySelector("[data-next-card-side]")

      expect(card?.hasAttribute("inert")).toBe(true)
      await act(async () => vi.advanceTimersByTimeAsync(900))
      expect(window.scrollY).toBe(979)
      expect(card?.hasAttribute("inert")).toBe(false)
    })

    it("跳ぶ前にボードを描き直しても（units を作り直しても）、画面を送り直さない", async () => {
      const scrollTo = mockScrollTo()
      const { rerender } = renderPendingJump()

      await act(async () => vi.advanceTimersByTimeAsync(100))
      rerender(
        <LayoutProbe onLayout={() => undefined}>
          <PathBoard
            acknowledgeAction={vi.fn().mockResolvedValue({ status: "failed" })}
            currentTileKey="passive-voice.practice"
            isCompleted={false}
            lumiPose="idle"
            pendingCelebrationTileKeys={["passive-voice.by-and-phrases"]}
            primaryAction={ACTION}
            units={[buildUnit(["completed", "completed", "completed", "current", "upcoming"])]}
          />
        </LayoutProbe>,
      )

      expect(scrollTo).toHaveBeenCalledTimes(2)
    })

    it("演出を終えた後に画面の下の知らせが開いてカードを覆ったときは、カードを見せる位置へだけ送り直し、跳ぶところを見せる位置へは送らない", async () => {
      const scrollTo = mockScrollTo()
      renderPendingJump()
      await act(async () => vi.advanceTimersByTimeAsync(900))
      const callCountBeforeNotice = scrollTo.mock.calls.length

      const notice = document.createElement("div")
      // Element.prototype の getBoundingClientRect を差し替えているので、知らせの要素にだけ画面に張り付いた位置を持たせる
      Object.defineProperty(notice, "getBoundingClientRect", { value: () => ({ bottom: 507, height: 97, left: 16, right: 304, top: 410, width: 288, x: 16, y: 410, toJSON: () => ({}) }) })
      act(() => bottomNoticeStore.register(notice))

      const scrollTopsAfterNotice = scrollTo.mock.calls.slice(callCountBeforeNotice).map(([options]) => (options as ScrollToOptions).top)
      expect(scrollTopsAfterNotice).toHaveLength(1)
      expect(scrollTopsAfterNotice).not.toContain(791)
      bottomNoticeStore.register(null)
    })
  })

  describe("画面の下の知らせ", () => {
    /**
     * element の getBoundingClientRect を、上下左右の端から作った矩形を返すように差し替える
     */
    const mockRect = (element: Element, rect: { bottom: number, left: number, right: number, top: number }) =>
      vi.spyOn(element, "getBoundingClientRect").mockReturnValue({ ...rect, height: rect.bottom - rect.top, width: rect.right - rect.left, x: rect.left, y: rect.top, toJSON: () => ({}) })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it("知らせが開いたら、次の 1 マスのカードを知らせの上に出す位置へ送り直す", () => {
      vi.stubGlobal("innerHeight", 667)
      const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
      renderBoard()
      expect(scrollTo).not.toHaveBeenCalled()

      mockRect(screen.getByRole("region", { name: "今日の 1 マスを進めましょう" }), { bottom: 524, left: 55, right: 355, top: 352 })
      mockRect(screen.getByRole("link", { name: "続きから" }), { bottom: 504, left: 70, right: 340, top: 450 })
      const notice = document.createElement("div")
      mockRect(notice, { bottom: 595, left: 16, right: 359, top: 497 })
      act(() => bottomNoticeStore.register(notice))

      expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", top: 43 })
      bottomNoticeStore.register(null)
    })

    it("知らせが高く、カードの主要ボタンを知らせの上に出すと主要ボタンが上の帯に隠れるときは、主要ボタンの上端を上の帯の下（scroll-margin-top）に合わせる", () => {
      vi.stubGlobal("innerHeight", 667)
      const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
      renderBoard()

      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      card.style.scrollMarginTop = "116px"
      mockRect(card, { bottom: 524, left: 55, right: 355, top: 352 })
      mockRect(screen.getByRole("link", { name: "続きから" }), { bottom: 504, left: 70, right: 340, top: 450 })
      const notice = document.createElement("div")
      mockRect(notice, { bottom: 595, left: 16, right: 359, top: 60 })
      act(() => bottomNoticeStore.register(notice))

      expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", top: 334 })
      bottomNoticeStore.register(null)
    })

    it("低い画面で、送り直す位置の縮めた帯の下端がカードの見出しの行を途中で横切るなら、行を帯の下に全部出す位置へずらす", () => {
      vi.stubGlobal("innerHeight", 375)
      const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
      renderBoard()

      // 667×375 の並び：縮めた帯は 16〜68px、カードの上の限り（scroll-margin-top）は 72px、ユニットの帯は縮めた帯の裏に隠れる位置にある
      const stickyBandAnchor = document.querySelector<HTMLElement>("section[aria-labelledby='path-heading'] > div.sticky")
      if (!stickyBandAnchor?.firstElementChild) throw new Error("縮めた帯が無い")
      stickyBandAnchor.style.top = "16px"
      Object.defineProperty(stickyBandAnchor.firstElementChild, "offsetHeight", { configurable: true, value: 52 })
      mockRect(screen.getByRole("heading", { level: 3, name: "受動態" }).closest("header") as Element, { bottom: 700, left: 0, right: 360, top: 500 })
      mockRect(document.querySelector("[data-tile-key=\"passive-voice.by-and-phrases\"]") as Element, { bottom: 938, left: 150, right: 230, top: 860 })
      const card = screen.getByRole("region", { name: "今日の 1 マスを進めましょう" })
      card.style.scrollMarginTop = "72px"
      mockRect(card, { bottom: 1084, left: 180, right: 480, top: 921 })
      mockRect(screen.getByRole("link", { name: "続きから" }), { bottom: 1070, left: 200, right: 460, top: 1016 })
      // 小見出し・見出し・2 行の説明。知らせの上にカードの下端を出す 893 では、見出し（59〜79px）を縮めた帯の下端が横切る
      const heading = within(card).getByRole("heading", { level: 2 })
      mockRect(heading.previousElementSibling as Element, { bottom: 946, left: 200, right: 460, top: 935 })
      mockRect(heading, { bottom: 972, left: 200, right: 460, top: 952 })
      const caption = heading.nextElementSibling as HTMLElement
      caption.style.lineHeight = "16px"
      mockRect(caption, { bottom: 1006, left: 200, right: 460, top: 974 })
      const notice = document.createElement("div")
      mockRect(notice, { bottom: 351, left: 280, right: 650, top: 207 })
      act(() => bottomNoticeStore.register(notice))

      expect(scrollTo).toHaveBeenLastCalledWith({ behavior: "instant", top: 884 })
      bottomNoticeStore.register(null)
    })

    it("知らせが開いても、カードを覆わなければ画面を動かさない", () => {
      vi.stubGlobal("innerHeight", 667)
      const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
      renderBoard()
      scrollTo.mockClear()

      // マスを 40% より下に置き、送り直せば動く位置にする
      mockRect(document.querySelector("[data-tile-key=\"passive-voice.by-and-phrases\"]") as Element, { bottom: 472, left: 150, right: 230, top: 400 })
      mockRect(screen.getByRole("region", { name: "今日の 1 マスを進めましょう" }), { bottom: 460, left: 55, right: 355, top: 288 })
      const notice = document.createElement("div")
      mockRect(notice, { bottom: 595, left: 16, right: 359, top: 497 })
      act(() => bottomNoticeStore.register(notice))

      expect(scrollTo).not.toHaveBeenCalled()
      bottomNoticeStore.register(null)
    })
  })

  describe("縮めた帯", () => {
    /**
     * 受動態のユニットの帯が画面の上に隠れた位置にして、スクロールを知らせる
     */
    const scrollUnitHeaderAbove = () => {
      const header = screen.getByRole("heading", { level: 3, name: "受動態" }).closest("header")
      if (!header?.parentElement) throw new Error("ユニットの帯が無い")
      // jsdom は位置を計算しないので、帯とユニットの位置を与える
      vi.spyOn(header, "getBoundingClientRect").mockReturnValue({ bottom: -60, height: 200, left: 0, right: 360, top: -260, width: 360, x: 0, y: -260, toJSON: () => ({}) })
      vi.spyOn(header.parentElement, "getBoundingClientRect").mockReturnValue({ bottom: 600, height: 860, left: 0, right: 360, top: -260, width: 360, x: 0, y: -260, toJSON: () => ({}) })
      fireEvent.scroll(window)
    }

    /**
     * 受動態の名前を持つ、読み上げから外した縮めた帯を探す。無ければ null
     */
    const findStickyBand = (): HTMLElement | null => screen.getAllByText("受動態").find(element => element.closest("[aria-hidden='true']"))?.closest<HTMLElement>("[aria-hidden='true']") ?? null

    it("帯が上に隠れたら、縮めた帯にユニットの番号・名前・進み・文法ガイドを出す", () => {
      renderBoard()
      expect(findStickyBand()?.hasAttribute("inert")).toBe(true)

      scrollUnitHeaderAbove()

      const band = findStickyBand()
      expect(band?.hasAttribute("inert")).toBe(false)
      expect(band?.textContent).toContain("ユニット 1")
      expect(band?.textContent).toContain("2 / 5")
      expect(band?.querySelector("a")?.getAttribute("href")).toBe("/grammar/passive-voice")
    })

    it("低い画面で縮めた帯の上を埋める地は、帯が上に隠れるまで消しておき、縮めた帯と一緒に出す", () => {
      renderBoard()
      const ground = findStickyBand()?.previousElementSibling
      expect(ground?.className).toContain("short-window:block")
      expect(ground?.className).toContain("opacity-0")

      scrollUnitHeaderAbove()

      expect(findStickyBand()?.previousElementSibling?.className).not.toContain("opacity-0")
    })

    it("縮めた帯の上を埋める地には、ページの背景の絵を画面の左上にそろえて描き、画面の大きさが変わったらそろえ直す", () => {
      renderBoard()
      const ground = findStickyBand()?.previousElementSibling
      const anchor = ground?.closest<HTMLElement>(".sticky")
      if (!anchor) throw new Error("縮めた帯を張り付かせる要素が無い")
      expect(ground?.className).toContain("app-backdrop-copy")

      // 左の列（72px）の右に置いたボードで、画面の幅が 667px
      vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({ bottom: 16, height: 0, left: 166, right: 646, top: 16, width: 480, x: 166, y: 16, toJSON: () => ({}) })
      vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(667)
      fireEvent(window, new Event("resize"))

      expect(anchor.style.getPropertyValue("--app-backdrop-offset-x")).toBe("-166px")
      expect(anchor.style.getPropertyValue("--app-backdrop-width")).toBe("667px")
    })

    it("縮めた帯は読み上げとタブの移動に入らない（元の帯のボタンだけを使う）", async () => {
      const user = userEvent.setup()
      renderBoard()
      scrollUnitHeaderAbove()

      expect(screen.getAllByRole("heading", { name: "受動態" })).toHaveLength(1)
      expect(screen.getAllByRole("progressbar")).toHaveLength(1)
      expect(screen.getAllByRole("link", { name: "受動態の文法ガイド" })).toHaveLength(1)
      const bandLink = findStickyBand()?.querySelector("a")
      expect(bandLink).toBeTruthy()
      const focusedElements: Element[] = []
      for (let index = 0; index < 9; index += 1) {
        await user.tab()
        if (document.activeElement) focusedElements.push(document.activeElement)
      }
      expect(focusedElements).toContain(screen.getByRole("link", { name: "受動態の文法ガイド" }))
      expect(focusedElements).not.toContain(bandLink)
    })

    it("全部の章を終えて帯が上に隠れたら、縮めた帯に 5 / 5 と端まで進んだバーを出し、番号の横に ✓ は出さない", () => {
      renderBoard({
        currentTileKey: null,
        isCompleted: true,
        primaryAction: { caption: "", heading: "見える章をすべて終えました", href: "/passages", label: "読みたい記事を選ぶ" },
        units: [buildUnit(["completed", "completed", "completed", "completed", "completed"])],
      })
      scrollUnitHeaderAbove()

      expect(findStickyBand()?.textContent).toContain("5 / 5")
      expect(findStickyBand()?.textContent).not.toContain("✓")
      expect(findStickyBand()?.querySelector("[role='progressbar']")?.getAttribute("aria-valuenow")).toBe("100")
    })
  })

  describe("ユニットを終えた後のルミ", () => {
    const ALL_DONE_ACTION = { caption: "", heading: "見える章をすべて終えました", href: "/passages", label: "読みたい記事を選ぶ" }

    /**
     * 現在地のルミの今の絵（idle の img）の src を読む
     */
    const readLumiSrc = () => document.querySelector("[data-lumi-part='idle'] img")?.getAttribute("src")

    // jsdom に Web Animations が無いので、すぐ終わる動きに差し替え、動きを減らす設定の流れ（ルミが消えて次に現れる）で進める
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] })
      vi.stubGlobal("matchMedia", (query: string) => ({ addEventListener: vi.fn(), matches: query === "(prefers-reduced-motion: reduce)", media: query, removeEventListener: vi.fn() }))
      Object.defineProperty(Element.prototype, "animate", { configurable: true, value: () => ({ cancel: vi.fn(), finish: vi.fn(), finished: Promise.resolve() }) })
      Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] })
    })

    afterEach(() => {
      Reflect.deleteProperty(Element.prototype, "animate")
      Reflect.deleteProperty(Element.prototype, "getAnimations")
    })

    /**
     * 全部の章を終え、章末テストのマスが演出待ちのボードを描く
     */
    const renderUnitCompletion = () => renderBoard({
      // 記録が saved だと、同じタブでは同じマスをもう演出しないので、ほかのテストのために failed を返す
      acknowledgeAction: vi.fn().mockResolvedValue({ status: "failed" }),
      currentTileKey: null,
      isCompleted: true,
      pendingCelebrationTileKeys: ["passive-voice.test"],
      primaryAction: ALL_DONE_ACTION,
      units: [buildUnit(["completed", "completed", "completed", "completed", "completed"])],
    })

    it("全部の章を終えたら喜ぶ絵にし、着地から 2.4 秒で、開き直したときと同じ待機の絵（proud）に替える", async () => {
      renderUnitCompletion()

      await vi.advanceTimersByTimeAsync(400)
      expect(readLumiSrc()).toContain("lumi-celebrate")
      await vi.advanceTimersByTimeAsync(2200)
      expect(readLumiSrc()).toContain("lumi-celebrate")
      await vi.advanceTimersByTimeAsync(400)
      expect(readLumiSrc()).toContain("lumi-proud")
    })

    it("ルミが跳ぶ間は次の 1 マスのカードを見せずに押せなくし（inert）、ルミが着地したら出す", async () => {
      renderUnitCompletion()

      const card = screen.getByRole("region", { name: ALL_DONE_ACTION.heading })
      expect(card.classList.contains("invisible")).toBe(true)
      expect(card.hasAttribute("inert")).toBe(true)
      await vi.advanceTimersByTimeAsync(400)
      expect(card.classList.contains("invisible")).toBe(false)
      expect(card.hasAttribute("inert")).toBe(false)
    })

    it("ルミが着地する前に押して飛ばしたら、次の 1 マスのカードをすぐに出す", async () => {
      renderUnitCompletion()

      fireEvent.keyDown(window, { key: "Enter" })
      await vi.advanceTimersByTimeAsync(0)
      expect(screen.getByRole("region", { name: ALL_DONE_ACTION.heading }).hasAttribute("inert")).toBe(false)
    })

    it("画面を押して飛ばしたら、1 秒を過ぎても押しの click が届くまでは次の 1 マスのカードを出さない（同じ押しでカードのボタンを押させない）", async () => {
      renderUnitCompletion()
      const card = screen.getByRole("region", { name: ALL_DONE_ACTION.heading })

      fireEvent.pointerDown(window)
      await act(async () => vi.advanceTimersByTimeAsync(1000))
      expect(card.classList.contains("invisible")).toBe(true)
      expect(card.hasAttribute("inert")).toBe(true)
      fireEvent.click(document.body)
      await vi.advanceTimersByTimeAsync(0)
      expect(card.classList.contains("invisible")).toBe(false)
      expect(card.hasAttribute("inert")).toBe(false)
    })

    it("画面を押して飛ばした指を離して click が来なければ（長押し）、0.3 秒で次の 1 マスのカードを出す", async () => {
      renderUnitCompletion()
      const card = screen.getByRole("region", { name: ALL_DONE_ACTION.heading })

      fireEvent.pointerDown(window)
      fireEvent.pointerUp(window)
      await act(async () => vi.advanceTimersByTimeAsync(299))
      expect(card.hasAttribute("inert")).toBe(true)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(card.hasAttribute("inert")).toBe(false)
    })

    it("ルミの着地が遅れても、演出を始めてから 1 秒で次の 1 マスのカードを出す", async () => {
      // 動きが終わらないので、ルミは着地しない
      Object.defineProperty(Element.prototype, "animate", { configurable: true, value: () => ({ cancel: vi.fn(), finish: vi.fn(), finished: new Promise(() => undefined) }) })
      renderUnitCompletion()
      const card = screen.getByRole("region", { name: ALL_DONE_ACTION.heading })

      await act(async () => vi.advanceTimersByTimeAsync(999))
      expect(card.hasAttribute("inert")).toBe(true)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(card.classList.contains("invisible")).toBe(false)
      expect(card.hasAttribute("inert")).toBe(false)
    })

    it("サーバーで描いた頁をハイドレートしたとき（ホームを直接開いたとき）は、次の 1 マスのカードを初めから出しておく", async () => {
      const serverBoard = (
        <PathBoard
          acknowledgeAction={vi.fn().mockResolvedValue({ status: "failed" })}
          currentTileKey={null}
          isCompleted
          lumiPose="idle"
          pendingCelebrationTileKeys={["passive-voice.test"]}
          primaryAction={ALL_DONE_ACTION}
          units={[buildUnit(["completed", "completed", "completed", "completed", "completed"])]}
        />
      )
      const container = document.createElement("div")
      container.innerHTML = renderToString(serverBoard)
      document.body.append(container)

      render(serverBoard, { container, hydrate: true })

      const card = screen.getByRole("region", { name: ALL_DONE_ACTION.heading })
      expect(card.classList.contains("invisible")).toBe(false)
      expect(card.hasAttribute("inert")).toBe(false)
    })

    it("喜ぶ絵の間に押して飛ばしたら、すぐに待機の絵に替える", async () => {
      renderUnitCompletion()

      await vi.advanceTimersByTimeAsync(1200)
      expect(readLumiSrc()).toContain("lumi-celebrate")
      fireEvent.keyDown(window, { key: "Enter" })
      await vi.advanceTimersByTimeAsync(0)
      expect(readLumiSrc()).toContain("lumi-proud")
    })
  })

  describe("異常系", () => {
    it("全部の章を終えていなければ、次の章を準備していることを出さない", () => {
      renderBoard()

      expect(screen.queryByText("次の章を準備しています")).toBeNull()
    })

    it("ルミがボードに居ない（マスが 1 つも無い）ときは、床の光の輪を出さない", () => {
      renderBoard({ currentTileKey: null, units: [] })

      expect(document.querySelector("[data-lumi-part='glow']")).toBeNull()
    })
  })
})
