import { render } from "@testing-library/react"
import { usePathname } from "next/navigation"
import { useEffect } from "react"

import { ScrollToTopOnPathChange } from "@/components/features/navigation/ScrollToTopOnPathChange"

const { pathname } = vi.hoisted(() => ({ pathname: { current: "/" } }))

vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }))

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
 * ScrollToTopOnPathChange を、ルートのレイアウトと同じく画面（ボード）より前に置いて描く
 */
function LayoutWithBoard() {
  return (
    <>
      <ScrollToTopOnPathChange />
      <FakeBoard />
    </>
  )
}

/**
 * 差し替えた usePathname が返すパスを path にして描き直し、Next.js が移った先の URL で描き直すのをまねる
 */
const moveTo = (rerender: (ui: React.ReactElement) => void, path: string) => {
  pathname.current = path
  rerender(<LayoutWithBoard />)
}

/**
 * ブラウザの戻る・進むと同じく、URL を着く先に替えてから popstate を送る
 */
const moveInHistoryTo = (rerender: (ui: React.ReactElement) => void, path: string) => {
  window.history.replaceState(null, "", path)
  window.dispatchEvent(new PopStateEvent("popstate"))
  moveTo(rerender, path)
}

describe("ScrollToTopOnPathChange", () => {
  beforeEach(() => {
    pathname.current = "/vocabulary"
    window.history.replaceState(null, "", "/vocabulary")
    vi.spyOn(window, "scrollTo").mockImplementation(() => undefined)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe("正常系", () => {
    it("ページの中のリンクでパスが変わったら、移った先を画面の上から開く", () => {
      const { rerender } = render(<LayoutWithBoard />)

      moveTo(rerender, "/vocabulary/words")

      expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", top: 0 })
    })

    it("ホームへ移ったときは、同じ描画でボードが useEffect で現在地へ送った位置を上書きしない", () => {
      const { rerender } = render(<LayoutWithBoard />)

      moveTo(rerender, "/")

      expect(vi.mocked(window.scrollTo).mock.calls).toEqual([
        [{ behavior: "instant", top: 0 }],
        [{ behavior: "instant", top: BOARD_CURRENT_TILE_TOP }],
      ])
    })

    it("戻るで来た頁から、リンクでまた別の頁へ移ったときは上から開く", () => {
      const { rerender } = render(<LayoutWithBoard />)

      moveInHistoryTo(rerender, "/grammar")
      moveTo(rerender, "/progress")

      expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ behavior: "instant", top: 0 })
    })
  })

  describe("異常系", () => {
    it("開いたとき（読み込み直しを含む）は、スクロールの位置を変えない", () => {
      render(<ScrollToTopOnPathChange />)

      expect(window.scrollTo).not.toHaveBeenCalled()
    })

    it("戻る・進むで移ったときは、ブラウザが戻した位置を変えない", () => {
      const { rerender } = render(<LayoutWithBoard />)

      moveInHistoryTo(rerender, "/grammar")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })

    it("パスが変わらない描き直し（クエリだけを替えたなど）では、スクロールの位置を変えない", () => {
      const { rerender } = render(<LayoutWithBoard />)

      moveTo(rerender, "/vocabulary")

      expect(window.scrollTo).not.toHaveBeenCalled()
    })
  })
})
