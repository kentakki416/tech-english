import { act, fireEvent, render, screen } from "@testing-library/react"

import { DailyLimitGuidance } from "@/components/features/plan/DailyLimitGuidance"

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

const UPSELL_IMPRESSION = {
  name: "upsell_impression",
  properties: { feature: "daily_new_passage_limit", surface: "daily_limit_wall" },
}

beforeEach(() => {
  /**
   * jsdom は scrollIntoView を持たない
   */
  Element.prototype.scrollIntoView = vi.fn()
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  trackEvent.mockReset()
})

describe("DailyLimitGuidance", () => {
  describe("正常系", () => {
    it("復習・単語帳・Pro の順に導線を出す", () => {
      render(<DailyLimitGuidance shouldMoveFocus limit={2} />)

      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["解いた問題を復習する", "/progress/history"],
        ["単語帳で復習する", "/vocabulary"],
        ["Pro プランを見る", "/settings/plan?from=daily_limit_wall"],
      ])
    })

    it("出たときに、フォーカスを見出しへ移す", () => {
      render(<DailyLimitGuidance shouldMoveFocus limit={2} />)

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: "今日の新しい問題は 2 問まで" }))
    })

    it("shouldMoveFocus が false なら、フォーカスも画面の位置も動かさない", () => {
      render(<DailyLimitGuidance limit={2} shouldMoveFocus={false} />)

      expect(document.activeElement).toBe(document.body)
      expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
    })

    it("見えたかを数えるのは、案内全体でなく Pro の案内の区画", () => {
      render(<DailyLimitGuidance limit={2} shouldMoveFocus={false} />)

      expect(findObservedElements().map(element => element.textContent)).toEqual(["Pro なら 1 日に何問でも解けますPro プランを見る"])
    })

    it("Pro の案内の区画が画面の外にある間や、半分に届かない間は、Pro の案内が見えたことを送らない", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<DailyLimitGuidance limit={2} shouldMoveFocus={false} />)

      notifyVisibleRatios(0)
      act(() => vi.advanceTimersByTime(5000))
      notifyVisibleRatios(0.4)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent).not.toHaveBeenCalled()
    })

    it("Pro の案内の区画の半分以上が 1 秒以上画面に入ったら、Pro の案内が見えたことを 1 回だけ送る", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<DailyLimitGuidance shouldMoveFocus limit={2} />)

      notifyVisibleRatios(0.5)
      act(() => vi.advanceTimersByTime(999))
      expect(trackEvent).not.toHaveBeenCalled()

      act(() => vi.advanceTimersByTime(1))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([[UPSELL_IMPRESSION]])
    })

    it("Pro の案内を押すと、押したことを送る", () => {
      render(<DailyLimitGuidance shouldMoveFocus limit={2} />)

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent).toHaveBeenCalledWith({
        name: "upsell_click",
        properties: { cta: "plan_page", feature: "daily_new_passage_limit", surface: "daily_limit_wall" },
      })
    })

    it("復習の導線を押しても、Pro の案内を押したことは送らない", () => {
      render(<DailyLimitGuidance shouldMoveFocus limit={2} />)

      fireEvent.click(screen.getByRole("link", { name: "解いた問題を復習する" }))

      expect(trackEvent).not.toHaveBeenCalled()
    })
  })
})
