import { act, fireEvent, render, screen, within } from "@testing-library/react"

import type { GetVocabularySummaryResponse } from "@repo/api-schema"

import VocabularyLoading from "@/app/(with-nav)/vocabulary/loading"
import { VocabularySummaryPanel } from "@/components/features/vocabulary/VocabularySummaryPanel"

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

const CARD_LIMIT_UPSELL_PROPERTIES = { feature: "vocabulary_card_limit", surface: "vocabulary_limit" }

/**
 * Free の alice が、今日の復習を 3 枚残してカードの数の上限（200 枚）に達した日の summary。overrides で項目を差し替える
 */
const buildSummary = (overrides: Partial<GetVocabularySummaryResponse> = {}): GetVocabularySummaryResponse => ({
  blocking_limits: { vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: null },
  due_count: 3,
  learning_count: 200,
  mastered_count: 10,
  new_count: 50,
  new_words_resume_tomorrow: false,
  next_due_date: "2027-01-10",
  today_new_count: 0,
  today_review_count: 3,
  usage: {
    vocabulary_cards: { limit: 200, remaining: 0, used: 200 },
    vocabulary_daily_reviews: { limit: 20, remaining: 20, used: 0 },
  },
  ...overrides,
})

/**
 * 要素の class から、列の数を決める指定（`md:grid-cols-…` など）だけを返す
 */
const pickGridColumnClasses = (element: Element | null) => (element?.className ?? "").split(/\s+/).filter(name => name.includes("grid-cols-"))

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

describe("VocabularySummaryPanel", () => {
  describe("正常系", () => {
    it("Free のカードの上限の日は、上限の案内と 1 回分のボタンの後に、Pro の 1 行とプランの画面へのリンクを出す", () => {
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      expect(screen.getByText("単語帳のカードは 200 枚まで")).toBeTruthy()
      expect(screen.getByText("Pro ならカードの枚数に上限がありません")).toBeTruthy()
      expect(screen.getAllByRole("link").map(link => [link.textContent, link.getAttribute("href")]).slice(0, 2)).toEqual([
        ["はじめる（3 枚）", "/vocabulary/session"],
        ["Pro プランを見る", "/settings/plan?from=vocabulary_limit"],
      ])
    })

    it("Free の 1 日の復習の上限の日は、今日の分が終わっていても、1 日に何枚でも復習できる Pro の 1 行を出す", () => {
      const summary = buildSummary({
        blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: { limit: 20 } },
        today_review_count: 0,
        usage: {
          vocabulary_cards: { limit: 200, remaining: 20, used: 180 },
          vocabulary_daily_reviews: { limit: 20, remaining: 0, used: 20 },
        },
      })

      render(<VocabularySummaryPanel firstCard={undefined} summary={summary} />)

      expect(screen.getByText("今日の分は終わりました")).toBeTruthy()
      expect(screen.getByText("Pro なら 1 日に何枚でも復習できます")).toBeTruthy()
    })

    it("見えたかを数えるのは、区画全体でなく Pro の案内", () => {
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      expect(findObservedElements().map(element => element.textContent)).toEqual(["Pro ならカードの枚数に上限がありませんPro プランを見る"])
    })

    it("Pro の案内が画面の外にある間は upsell_impression を送らず、半分以上が 1 秒以上画面に入ったら 1 回だけ送る", () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      notifyVisibleRatios(0)
      act(() => vi.advanceTimersByTime(5000))
      expect(trackEvent).not.toHaveBeenCalled()

      notifyVisibleRatios(0.5)
      act(() => vi.advanceTimersByTime(1000))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([[{ name: "upsell_impression", properties: CARD_LIMIT_UPSELL_PROPERTIES }]])
    })

    it("Pro の案内を押すと upsell_click を送る", () => {
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent).toHaveBeenCalledWith({ name: "upsell_click", properties: { ...CARD_LIMIT_UPSELL_PROPERTIES, cta: "plan_page" } })
    })

    it("今日の分は 768px（md）から 2 列にし、640〜767px はカードの束を下に置く 1 列のままにする。骨組みも同じ幅で並びを替える", () => {
      const panel = render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)
      const todaySection = within(panel.container).getByRole("heading", { name: "今日の分" }).closest("section")
      const skeleton = render(<VocabularyLoading />)
      const skeletonTodayBlock = skeleton.container.querySelector("main > .grid")

      expect(pickGridColumnClasses(todaySection)).toEqual(["md:grid-cols-[minmax(0,1fr)_minmax(0,320px)]"])
      expect(pickGridColumnClasses(skeletonTodayBlock)).toEqual(pickGridColumnClasses(todaySection))
    })

    it("カードの束の見本は、区画が狭くて「はじめる」に重なっても押す操作を取らない", () => {
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      const todaySection = screen.getByRole("heading", { name: "今日の分" }).closest("section")
      expect(todaySection?.querySelector(":scope > [aria-hidden='true']")?.className).toContain("pointer-events-none")
    })

    it("最後の段階まで進んだ単語の数と復習の間隔の最後を、答えのボタンの「覚えた」を使った「覚えた単語」と呼ばず、「定着した単語」と呼ぶ", () => {
      render(<VocabularySummaryPanel firstCard={undefined} summary={buildSummary()} />)

      expect(screen.getAllByText("定着した単語")).toHaveLength(2)
      expect(screen.queryByText(/覚えた単語/)).toBeNull()
    })
  })

  describe("異常系", () => {
    it("上限で何も止めていない（Pro と公開記念の期間を含む）ときは、Pro の案内を出さず、見えたかも数えない", () => {
      const summary = buildSummary({
        blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
        usage: {
          vocabulary_cards: { limit: null, remaining: null, used: 200 },
          vocabulary_daily_reviews: { limit: null, remaining: null, used: 0 },
        },
      })

      render(<VocabularySummaryPanel firstCard={undefined} summary={summary} />)

      expect(screen.queryByRole("link", { name: "Pro プランを見る" })).toBeNull()
      expect(findObservedElements()).toEqual([])
    })

    it("Free でも上限の前（残りがある）ときは、残りの数だけを出し、Pro の案内は出さない", () => {
      const summary = buildSummary({
        blocking_limits: { vocabulary_cards: null, vocabulary_daily_reviews: null },
        learning_count: 150,
        today_new_count: 5,
        usage: {
          vocabulary_cards: { limit: 200, remaining: 50, used: 150 },
          vocabulary_daily_reviews: { limit: 20, remaining: 20, used: 0 },
        },
      })

      render(<VocabularySummaryPanel firstCard={undefined} summary={summary} />)

      expect(screen.getByText("カード あと 50 枚")).toBeTruthy()
      expect(screen.queryByRole("link", { name: "Pro プランを見る" })).toBeNull()
      expect(findObservedElements()).toEqual([])
    })
  })
})
