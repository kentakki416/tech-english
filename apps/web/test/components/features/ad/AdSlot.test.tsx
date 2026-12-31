import { act, fireEvent, render, screen } from "@testing-library/react"

import type { GetUserPlanResponse } from "@repo/api-schema"

import { AdSlot } from "@/components/features/ad/AdSlot"
import { getUserPlan } from "@/features/plan/get-user-plan"
import { ApiClientError } from "@/libs/api-client"

import { notifyVisibleRatios, stubIntersectionObserver } from "../../../helpers/fake-intersection-observer"

const { requestCookies, trackEvent } = vi.hoisted(() => ({ requestCookies: new Map<string, string>(), trackEvent: vi.fn() }))

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = requestCookies.get(name)
      return value === undefined ? undefined : { name, value }
    },
  }),
}))
vi.mock("next/navigation", async importOriginal => ({ ...await importOriginal<typeof import("next/navigation")>(), usePathname: () => "/passages" }))
vi.mock("@/features/plan/get-user-plan", () => ({ getUserPlan: vi.fn() }))
vi.mock("@/libs/event-tracker", () => ({ trackEvent }))

// Next.js の Link は App Router の中でしか移らないので、押しても移らない a に置き換える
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

const ENTITLEMENTS = {
  can_change_playback_rate: false,
  can_follow_highlight: false,
  can_play_by_paragraph: false,
  can_practice_all_grammar_chapters: false,
  can_see_detailed_analytics: false,
  daily_new_passage_limit: 2,
  should_show_ads: true,
  vocabulary_card_limit: 200,
  vocabulary_daily_review_limit: 20,
}

/**
 * shouldShowAds（広告を出すか）と、今日始めた新しい問題の数（dailyNewPassagesUsed。省くと 1）を api が返したときの、自分のプランのレスポンスを作る
 */
const buildUserPlan = (shouldShowAds: boolean, dailyNewPassagesUsed = 1): GetUserPlanResponse => ({
  checkout: { block_reason: null, can_start: true, is_yearly_trial_available: true, promo_ends_at: null },
  ends_at: null,
  entitlements: { ...ENTITLEMENTS, should_show_ads: shouldShowAds },
  is_promo_pro: false,
  plan: shouldShowAds ? "free" : "pro",
  plans: [],
  should_show_promo_ending_notice: false,
  should_show_trial_ending_notice: false,
  subscription: null,
  usage: { daily_new_passages: { limit: 2, used: dailyNewPassagesUsed } },
})

const LIST_INLINE_EVENT_PROPERTIES = { creative_id: "pro_unlimited_passages", page: "/passages", placement: "list_inline", source_id: "house" }

const LIST_INLINE_UPSELL_PROPERTIES = { feature: "daily_new_passage_limit", surface: "ad_slot" }

beforeEach(() => {
  stubIntersectionObserver()
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible")
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  trackEvent.mockReset()
  requestCookies.clear()
  document.cookie = "dismissed_house_ads=; path=/; max-age=0"
  document.cookie = "house_ad_views=; path=/; max-age=0"
})

describe("AdSlot", () => {
  describe("正常系", () => {
    it("広告を出す利用者には、お知らせの印・見出し・プランの画面へのリンクを持つ枠を出す", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))

      render(await AdSlot({ placement: "list_inline" }))

      expect(screen.getByRole("complementary", { name: "tech-english からのお知らせ" })).toBeTruthy()
      expect(screen.getByText("Pro なら 1 日に何問でも解けます")).toBeTruthy()
      expect(screen.getByRole("link", { name: "Pro プランを見る" }).getAttribute("href")).toBe("/settings/plan?from=ad_slot")
      expect(trackEvent).not.toHaveBeenCalled()
    })

    it("枠の半分以上が 1 秒以上画面に入ったら、ad_impression と Pro の案内の upsell_impression を 1 回だけ送る", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))

      notifyVisibleRatios(0.3)
      act(() => vi.advanceTimersByTime(5000))
      expect(trackEvent).not.toHaveBeenCalled()

      notifyVisibleRatios(0.6)
      act(() => vi.advanceTimersByTime(1000))
      notifyVisibleRatios(0)
      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls).toEqual([
        [{ name: "ad_impression", properties: LIST_INLINE_EVENT_PROPERTIES }],
        [{ name: "upsell_impression", properties: LIST_INLINE_UPSELL_PROPERTIES }],
      ])
    })

    it("見えたら、そのカードの今日見えた回数を今の cookie に 1 つ足す", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))
      document.cookie = "house_ad_views=pro_unlimited_passages:1.pro_unlimited_vocabulary:2; path=/"

      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(1000))

      expect(document.cookie).toContain("house_ad_views=pro_unlimited_passages:2.pro_unlimited_vocabulary:2")
    })

    it("リンクを押すと、ad_click と Pro の案内の upsell_click を送る", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))

      fireEvent.click(screen.getByRole("link", { name: "Pro プランを見る" }))

      expect(trackEvent.mock.calls).toEqual([
        [{ name: "ad_click", properties: LIST_INLINE_EVENT_PROPERTIES }],
        [{ name: "upsell_click", properties: { ...LIST_INLINE_UPSELL_PROPERTIES, cta: "plan_page" } }],
      ])
    })

    it("「×」で閉じると枠を消し、閉じたカードを cookie に覚えて ad_dismissed を送る", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))

      fireEvent.click(screen.getByRole("button", { name: "このお知らせを閉じる" }))

      expect(screen.queryByRole("complementary")).toBeNull()
      expect(document.cookie).toContain("dismissed_house_ads=pro_unlimited_passages")
      expect(trackEvent).toHaveBeenCalledWith({ name: "ad_dismissed", properties: LIST_INLINE_EVENT_PROPERTIES })
    })

    it("別々のタブで開いた枠を順に閉じても、先に閉じたカードを cookie から消さない", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(
        <>
          {await AdSlot({ placement: "list_inline" })}
          {await AdSlot({ placement: "grammar_chapter_end" })}
        </>,
      )
      const [listInlineCloseButton, grammarCloseButton] = screen.getAllByRole("button", { name: "このお知らせを閉じる" })

      fireEvent.click(listInlineCloseButton)
      fireEvent.click(grammarCloseButton)

      expect(document.cookie).toContain("dismissed_house_ads=pro_unlimited_passages.pro_unlimited_vocabulary")
    })

    it("見えて 1 秒たつ前に閉じたら、ad_impression を送らない", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))

      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(500))
      fireEvent.click(screen.getByRole("button", { name: "このお知らせを閉じる" }))
      act(() => vi.advanceTimersByTime(5000))

      expect(trackEvent.mock.calls.map(([event]) => event.name)).toEqual(["ad_dismissed"])
    })

    it("1 秒たつ前に半分を割った知らせが、ほかの知らせとまとめて届いても、1 秒を数え直す", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] })
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      render(await AdSlot({ placement: "list_inline" }))

      notifyVisibleRatios(1)
      act(() => vi.advanceTimersByTime(900))
      notifyVisibleRatios(0.3, 0.8)
      act(() => vi.advanceTimersByTime(100))
      expect(trackEvent).not.toHaveBeenCalled()

      act(() => vi.advanceTimersByTime(900))
      expect(trackEvent.mock.calls.map(([event]) => event.name)).toEqual(["ad_impression", "upsell_impression"])
    })

    it("今日閉じたカードは出さず、同じ位置に出せる次のカードを出す", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      requestCookies.set("dismissed_house_ads", "pro_unlimited_passages")

      render(await AdSlot({ placement: "result_footer" }))

      expect(screen.getByText("Pro なら単語帳のカードを何枚でも")).toBeTruthy()
    })

    it("今日 3 回見せたカードは出さず、同じ位置に出せる次のカードを出す", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      requestCookies.set("house_ad_views", "pro_unlimited_passages:3")

      render(await AdSlot({ placement: "home_aside" }))

      expect(screen.getByText("Pro なら単語帳のカードを何枚でも")).toBeTruthy()
    })

    it("今日まだ新しい問題を始めていない人には、量の案内でなく次のカードを出す", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true, 0))

      render(await AdSlot({ placement: "home_aside" }))

      expect(screen.getByText("Pro なら単語帳のカードを何枚でも")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("広告を出さない利用者（Pro）には、何も描かず何も送らない", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(false))

      const { container } = render(await AdSlot({ placement: "home_aside" }))

      expect(container.innerHTML).toBe("")
      expect(trackEvent).not.toHaveBeenCalled()
    })

    it("プランを読めなかったときは、何も描かない", async () => {
      vi.mocked(getUserPlan).mockRejectedValue(new ApiClientError(503))

      const { container } = render(await AdSlot({ placement: "home_aside" }))

      expect(container.innerHTML).toBe("")
    })

    it("位置に出せるカードがすべて今日 3 回見えていたら、何も描かずに ad_unfilled を送る", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      requestCookies.set("house_ad_views", "pro_unlimited_passages:3")

      const { container } = render(await AdSlot({ placement: "list_inline" }))

      expect(container.innerHTML).toBe("")
      expect(trackEvent).toHaveBeenCalledWith({ name: "ad_unfilled", properties: { placement: "list_inline", tried: "house" } })
    })

    it("位置に出せるカードをすべて今日閉じていたら、何も描かずに ad_unfilled を送る", async () => {
      vi.mocked(getUserPlan).mockResolvedValue(buildUserPlan(true))
      requestCookies.set("dismissed_house_ads", "pro_unlimited_passages")

      const { container } = render(await AdSlot({ placement: "list_inline" }))

      expect(container.innerHTML).toBe("")
      expect(trackEvent).toHaveBeenCalledWith({ name: "ad_unfilled", properties: { placement: "list_inline", tried: "house" } })
    })
  })
})
