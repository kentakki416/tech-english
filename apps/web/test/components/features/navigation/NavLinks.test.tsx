import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { usePathname } from "next/navigation"
import { cloneElement, useEffect } from "react"

import { NavLinks } from "@/components/features/navigation/NavLinks"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

/**
 * Next.js の Link は App Router の中でしか移らないので、onNavigate の約束（修飾キーを押さずに押したときだけ呼び、新しいタブで開くときは呼ばない）だけを持つ a に置き換える
 */
vi.mock("next/link", () => ({
  default: ({ children, onClick, onNavigate, ...props }: React.ComponentProps<"a"> & { onNavigate?: () => void }) => (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event)
        event.preventDefault()
        if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) onNavigate?.()
      }}
    >
      {children}
    </a>
  ),
}))

const LABELS = ["ホーム", "読解", "単語", "文法", "進捗"]

const BOARD_CURRENT_TILE_TOP = 836

/**
 * ホームのボードの代わりに、パスが `/` になったら useEffect で現在地へ送る
 */
function FakeBoard() {
  const path = usePathname()
  useEffect(() => {
    if (path === "/") window.scrollTo({ behavior: "instant", top: BOARD_CURRENT_TILE_TOP })
  }, [path])
  return null
}

/**
 * AppShell と同じく、本文（ボード）を下のタブより前に並べる。兄弟の effect は前から順に動くので、ナビが useEffect だとボードの後に動く
 */
function BoardBeforeBottomNav() {
  return (
    <>
      <FakeBoard />
      <NavLinks layout="bottom" />
    </>
  )
}

/**
 * 描いたリンクのうち、今いる項目の印（aria-current="page"）が付いたものを返す
 */
const findCurrentLinks = (): HTMLElement[] =>
  screen.getAllByRole("link").filter(link => link.getAttribute("aria-current") === "page")

/**
 * usePathname を差し替えているので、Next.js が移った先の URL を描くのと同じく、パスを変えて描き直す。
 * 同じ要素を渡すと React が描き直しを省くので、写しを渡す
 */
const moveTo = (rerender: (ui: React.ReactElement) => void, ui: React.ReactElement, path: string) => {
  pathname.current = path
  rerender(cloneElement(ui))
}

describe("NavLinks", () => {
  beforeEach(() => {
    pathname.current = "/"
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it.each(["bottom", "side"] as const)("%s：5 つの項目を、アイコンだけの幅でもラベルの名前で読み上げる", (layout) => {
      render(<NavLinks layout={layout} />)

      const links = within(screen.getByRole("list")).getAllByRole("link")
      expect(links.map(link => link.textContent)).toEqual(LABELS)
      expect(screen.getByRole("link", { name: "読解" }).getAttribute("href")).toBe("/passages")
      expect(screen.getByRole("link", { name: "進捗" }).getAttribute("href")).toBe("/progress")
    })

    it("開始確認（/passages/42）では読解だけに今いる印を付ける", () => {
      pathname.current = "/passages/42"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "読解" })])
    })

    it("学習履歴（/progress/history）では進捗に今いる印を付ける", () => {
      pathname.current = "/progress/history"
      render(<NavLinks layout="bottom" />)

      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "進捗" })])
    })

    it("デザインの見本を出すときは、5 つの項目の後ろに足し、その下の URL で今いる印を付ける", () => {
      pathname.current = "/design"
      render(<NavLinks isDesignGalleryShown layout="side" />)

      const links = within(screen.getByRole("list")).getAllByRole("link")
      expect(links.map(link => link.textContent)).toEqual([...LABELS, "デザイン"])
      expect(findCurrentLinks()).toEqual([screen.getByRole("link", { name: "デザイン" })])
    })

    it.each(["bottom", "side"] as const)("%s：ほかの画面の項目を押して移ったら、移った先を画面の上から開く", async (layout) => {
      const user = userEvent.setup()
      const ui = <NavLinks layout={layout} />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "文法" }))
      moveTo(rerender, ui, "/grammar")

      expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", top: 0 })
    })

    it("ホームへ移ったときは、同じ描画でボードが useEffect で現在地へ送った位置を上書きしない", async () => {
      pathname.current = "/grammar"
      const user = userEvent.setup()
      const ui = <BoardBeforeBottomNav />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "ホーム" }))
      moveTo(rerender, ui, "/")

      expect(vi.mocked(window.scrollTo).mock.lastCall).toEqual([{ behavior: "instant", top: BOARD_CURRENT_TILE_TOP }])
    })

    it("開始確認（/passages/42）から読解を押して一覧へ移ったときも、上から開く", async () => {
      pathname.current = "/passages/42"
      const user = userEvent.setup()
      const ui = <NavLinks layout="bottom" />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "読解" }))
      moveTo(rerender, ui, "/passages")

      expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", top: 0 })
    })

    it("今いる画面の項目をもう一度押したら、すぐ 1 回だけ上へ送り、その後にページの中のリンクで移ったときは送らない", async () => {
      pathname.current = "/grammar"
      const user = userEvent.setup()
      const ui = <NavLinks layout="bottom" />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "文法" }))
      expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", top: 0 })

      moveTo(rerender, ui, "/grammar/passive-voice")

      expect(window.scrollTo).toHaveBeenCalledOnce()
    })

    it("Tab で項目を上から順に移る", async () => {
      const user = userEvent.setup()
      render(<NavLinks layout="side" />)

      for (const label of LABELS) {
        await user.tab()
        expect(screen.getByRole("link", { name: label })).toBe(document.activeElement)
      }
    })
  })

  describe("異常系", () => {
    it("設定ではどの項目にも今いる印を付けない", () => {
      pathname.current = "/settings"
      render(<NavLinks layout="side" />)

      expect(findCurrentLinks()).toEqual([])
    })

    it("ナビを押さずに移ったとき（戻る・進む・ページの中のリンク）は、スクロールの位置を変えない", () => {
      const ui = <NavLinks layout="bottom" />
      const { rerender } = render(ui)

      moveTo(rerender, ui, "/grammar")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })

    it("Ctrl を押しながら押したとき（新しいタブで開く）は、その後にページの中のリンクで同じ画面へ移っても、スクロールの位置を変えない", async () => {
      const user = userEvent.setup()
      const ui = <NavLinks layout="side" />
      const { rerender } = render(ui)

      await user.keyboard("{Control>}")
      await user.click(screen.getByRole("link", { name: "文法" }))
      await user.keyboard("{/Control}")
      moveTo(rerender, ui, "/grammar")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })

    it("押した先へ着く前に戻るを押し、戻った先が押した先と同じ画面のときは、スクロールの位置を変えない", async () => {
      const user = userEvent.setup()
      const ui = <NavLinks layout="bottom" />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "文法" }))
      window.dispatchEvent(new PopStateEvent("popstate"))
      moveTo(rerender, ui, "/grammar")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })

    it("押した先と違う画面へ移ったとき（押した後に戻るを押したなど）は、スクロールの位置を変えない", async () => {
      const user = userEvent.setup()
      const ui = <NavLinks layout="bottom" />
      const { rerender } = render(ui)

      await user.click(screen.getByRole("link", { name: "文法" }))
      moveTo(rerender, ui, "/progress")
      moveTo(rerender, ui, "/grammar")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })
  })
})
