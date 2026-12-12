import { act, fireEvent, render, screen } from "@testing-library/react"
import { StrictMode } from "react"

import { StreakRescueNotice } from "@/components/features/streak/StreakRescueNotice"
import { bottomNoticeStore } from "@/libs/bottom-notice"

const STORAGE_KEY = "tech-english:streak-rescue-notice"

const MESSAGE = "昨日はお休みにして、連続日数をつなぎました。救済は残り 1 つです"

/**
 * 昨日を救済した知らせを、開発の Strict Mode で描く
 */
const renderNotice = () => render(
  <StrictMode>
    <StreakRescueNotice message={MESSAGE} rescuedDate="2026-12-05" />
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

describe("StreakRescueNotice", () => {
  describe("正常系", () => {
    it("まだ知らせていない救済の日なら、知らせを出し、開いている間は覚えない", () => {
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

    it("閉じるとすぐ消え、救済の日を覚える", () => {
      renderNotice()

      fireEvent.click(screen.getByRole("button", { name: "知らせを閉じる" }))

      expect(screen.queryByRole("status")).toBeNull()
      expect(bottomNoticeStore.read()).toBeNull()
      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })

    it("ページを離れる（アンマウント）と救済の日を覚える", () => {
      const { unmount } = renderNotice()

      unmount()
      act(() => vi.runAllTimers())

      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })

    it("ページを閉じる（pagehide）と救済の日を覚える", () => {
      renderNotice()

      act(() => {
        window.dispatchEvent(new Event("pagehide"))
      })

      expect(window.localStorage.getItem(STORAGE_KEY)).toBe("2026-12-05")
    })
  })

  describe("異常系", () => {
    it("同じ救済の日を知らせた後なら出さない", () => {
      window.localStorage.setItem(STORAGE_KEY, "2026-12-05")

      renderNotice()

      expect(screen.queryByRole("status")).toBeNull()
    })

    it("前に知らせたのが別の日なら出す", () => {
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
