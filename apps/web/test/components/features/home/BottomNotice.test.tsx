import { act, fireEvent, render, screen } from "@testing-library/react"
import { type ComponentProps, StrictMode } from "react"

import { BottomNotice } from "@/components/features/home/BottomNotice"
import { bottomNoticeStore } from "@/libs/bottom-notice"

const STORAGE_KEY = "tech-english:test-notice"

const MESSAGE = "昨日はお休みにして、連続日数をつなぎました。救済は残り 1 つです"

/**
 * 値 2026-12-05 の知らせを、開発の Strict Mode で描く
 */
const renderNotice = (props: Pick<ComponentProps<typeof BottomNotice>, "action" | "marker"> = {}) => render(
  <StrictMode>
    <BottomNotice message={MESSAGE} seenStorageKey={STORAGE_KEY} seenValue="2026-12-05" {...props} />
  </StrictMode>,
)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
  window.localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe("BottomNotice", () => {
  describe("正常系", () => {
    it("まだ知らせていない値なら、知らせを出し、開いている間は覚えない", () => {
      renderNotice()
      act(() => vi.runAllTimers())

      expect(screen.getByRole("status").textContent).toContain(MESSAGE)
      expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    it("ページの終わりに置いて画面の下に張り付け、開いたことをボードに伝える", () => {
      const onOpen = vi.fn()
      const unsubscribe = bottomNoticeStore.subscribeOpen(onOpen)

      renderNotice()

      const notice = screen.getByRole("status")
      expect(notice.className).toContain("sticky")
      expect(notice.className).toContain("bottom-[calc(var(--nav-bar-h)+env(safe-area-inset-bottom)+1rem)]")
      expect(bottomNoticeStore.read()).toBe(notice)
      expect(onOpen).toHaveBeenCalled()
      unsubscribe()
    })

    it("marker を文の前に、action を文の下に出す", () => {
      renderNotice({
        action: <a href="/settings/plan">プランを見る</a>,
        marker: <span data-testid="notice-marker" />,
      })

      const message = screen.getByText(MESSAGE)
      expect(screen.getByTestId("notice-marker").compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(message.compareDocumentPosition(screen.getByRole("link", { name: "プランを見る" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })

    it("marker を渡さなければ、文の前に何も出さない", () => {
      renderNotice()

      expect(screen.getByText(MESSAGE).parentElement?.previousElementSibling).toBeNull()
    })

    it("閉じるとすぐ消え、値を覚える", () => {
      renderNotice()

      fireEvent.click(screen.getByRole("button", { name: "知らせを閉じる" }))

      expect(screen.queryByRole("status")).toBeNull()
      expect(bottomNoticeStore.read()).toBeNull()
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })

    it("ページを離れる（アンマウント）と値を覚える", () => {
      const { unmount } = renderNotice()

      unmount()
      act(() => vi.runAllTimers())

      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })

    it("ページを閉じる（pagehide）と値を覚える", () => {
      renderNotice()

      act(() => {
        window.dispatchEvent(new Event("pagehide"))
      })

      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })
  })

  describe("異常系", () => {
    it("同じ値を知らせた後なら出さない", () => {
      window.localStorage.setItem(STORAGE_KEY, "2026-12-05")

      renderNotice()

      expect(screen.queryByRole("status")).toBeNull()
    })

    it("前に知らせたのが別の値なら出す", () => {
      window.localStorage.setItem(STORAGE_KEY, "2026-11-20")

      renderNotice()

      expect(screen.getByRole("status")).toBeTruthy()
    })

    it("localStorage が使えなくても出し、閉じればその場は消える", () => {
      vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new Error("blocked")
      })
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new Error("blocked")
      })

      renderNotice()
      expect(screen.getByRole("status")).toBeTruthy()

      fireEvent.click(screen.getByRole("button", { name: "知らせを閉じる" }))
      expect(screen.queryByRole("status")).toBeNull()
    })
  })
})
