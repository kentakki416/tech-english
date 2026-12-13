import { act, fireEvent, render, screen } from "@testing-library/react"

import { GrammarChapterLockGuidance } from "@/components/features/plan/GrammarChapterLockGuidance"

import { findObservedElements, notifyVisibleRatios, stubIntersectionObserver } from "../../../helpers/fake-intersection-observer"

const { trackEvent } = vi.hoisted(() => ({ trackEvent: vi.fn() }))

vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

/**
 * Next.js の Link は App Router の中でしか移らないので、押しても移らない a に置き換える
 */
vi.mock("next/link", () => ({
  default: ({ children, onClick, ...props }: React.ComponentProps<"a">) => (
    <a
      {...props}
      onClick={(event) => {
        onClick?.(event)
        event.preventDefault()
      }}
    >
      {children}
    </a>
  ),
}))

const UPSELL_PROPERTIES = { feature: "grammar_chapter_locked", surface: "locked_chapter" }

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  trackEvent.mockReset()
})

describe("GrammarChapterLockGuidance", () => {
  describe("正常系", () => {
    it("解説を読む・ホームのボードへ・Pro の案内の順に出す", () => {
      render(<GrammarChapterLockGuidance readHref="/grammar/relative-clauses/basics" />)

      expect(screen.getByRole("heading", { name: "この章の問題は Pro で解けます" })).toBeTruthy()
      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["解説を読む", "/grammar/relative-clauses/basics"],
        ["ホームのボードへ", "/"],
        ["Pro プランを見る", "/settings/plan?from=locked_chapter"],
      ])
      expect(screen.getByText("Pro なら、この章の確認問題と章末テストを解けます")).toBeTruthy()
    })

    it("見えたかを数えるのは、案内全体でなく Pro の案内", () => {
      render(<GrammarChapterLockGuidance readHref={null} />)

      expect(findObservedElements().map(element => element.textContent)).toEqual(["Pro なら、この章の確認問題と章末テストを解けますPro プランを見る"])
    })

    it("Pro の案内が画面の外にある間は upsell_impression を送らず、半分以上が 1 秒以上画面に入ったら 1 回だけ送る", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<GrammarChapterLockGuidance readHref={null} />)

      notifyVisibleRatios(0)
      act(() => vi.advanceTimersByTime(5000))
      expect(trackEvent).not.toHaveBeenCalled()

      notifyVisibleRatios(0.5)
      act(() => vi.advanceTimersByTime(1000))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_impression", properties: UPSELL_PROPERTIES }]])
    })

    it("Pro の案内を押すと upsell_click を送る", () => {
      render(<GrammarChapterLockGuidance readHref={null} />)

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent).toHaveBeenCalledWith({ name: "upsell_click", properties: { ...UPSELL_PROPERTIES, cta: "plan_page" } })
    })
  })

  describe("異常系", () => {
    it("もう解説を開いている（readHref が null）ときは、解説を読むボタンを出さない", () => {
      render(<GrammarChapterLockGuidance readHref={null} />)

      expect(screen.queryByRole("link", { name: "解説を読む" })).toBeNull()
      expect(screen.getByRole("link", { name: "ホームのボードへ" })).toBeTruthy()
    })
  })
})
