import { fireEvent, render, screen } from "@testing-library/react"

import type { StartAttemptLimitErrorDetail } from "@repo/api-schema"

import { DailyLimitGuidance } from "@/components/features/plan/DailyLimitGuidance"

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

const LIMIT_DETAIL: StartAttemptLimitErrorDetail = {
  code: "daily_new_passage_limit",
  message: "The daily limit of new passages for the free plan has been reached",
  meta: { limit: 2, remaining: 0, resets_at: "2026-12-12T15:00:00.000Z" },
  path: [],
}

beforeEach(() => {
  /**
   * jsdom は scrollIntoView を持たない
   */
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  trackEvent.mockReset()
})

describe("DailyLimitGuidance", () => {
  describe("正常系", () => {
    it("復習・単語帳・Pro の順に導線を出す", () => {
      render(<DailyLimitGuidance detail={LIMIT_DETAIL} />)

      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")])).toEqual([
        ["解いた問題を復習する", "/progress/history"],
        ["単語帳で復習する", "/vocabulary"],
        ["Pro プランを見る", "/settings/plan?from=daily_limit_wall"],
      ])
    })

    it("出たときに、フォーカスを見出しへ移し、Pro の案内が見えたことを 1 回送る", () => {
      render(<DailyLimitGuidance detail={LIMIT_DETAIL} />)

      expect(document.activeElement).toBe(screen.getByRole("heading", { name: "今日の新しい問題は 2 問まで" }))
      expect(trackEvent).toHaveBeenCalledTimes(1)
      expect(trackEvent).toHaveBeenCalledWith({
        name: "upsell_impression",
        properties: { feature: "daily_new_passage_limit", surface: "daily_limit_wall" },
      })
    })

    it("Pro の案内を押すと、押したことを送る", () => {
      render(<DailyLimitGuidance detail={LIMIT_DETAIL} />)
      trackEvent.mockClear()

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent).toHaveBeenCalledWith({
        name: "upsell_click",
        properties: { cta: "plan_page", feature: "daily_new_passage_limit", surface: "daily_limit_wall" },
      })
    })

    it("復習の導線を押しても、Pro の案内を押したことは送らない", () => {
      render(<DailyLimitGuidance detail={LIMIT_DETAIL} />)
      trackEvent.mockClear()

      fireEvent.click(screen.getByRole("link", { name: "解いた問題を復習する" }))

      expect(trackEvent).not.toHaveBeenCalled()
    })
  })
})
