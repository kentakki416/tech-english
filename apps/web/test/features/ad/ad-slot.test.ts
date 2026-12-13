import { resolveAdSlotFill, shouldPlaceListInlineAdAfterRow } from "@/features/ad/ad-slot"

/**
 * 今日新しい問題を 1 問始め、閉じたカードも見えたカードも無い端末の状態
 */
const STARTED_TODAY_CONTEXT = { dailyNewPassagesUsed: 1, dismissedHouseAdIds: [], houseAdViewCounts: {} }

describe("resolveAdSlotFill", () => {
  describe("正常系", () => {
    it("位置に出せる自社の枠のカードで埋める", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, placement: "list_inline" })

      expect(fill).toEqual({
        creative: {
          id: "pro_unlimited_passages",
          body: "新しい問題の 1 日の上限がなくなります。解き直しは Free でも何度でもできます。",
          cta: "Pro プランを見る",
          href: "/settings/plan?from=ad_slot",
          label: "notice",
          sourceId: "house",
          title: "Pro なら 1 日に何問でも解けます",
          upsell: { cta: "plan_page", feature: "daily_new_passage_limit" },
        },
        kind: "filled",
      })
    })

    it("今日閉じたカードは飛ばし、同じ位置に出せる次のカードで埋める", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, dismissedHouseAdIds: ["pro_unlimited_passages"], placement: "result_footer" })

      expect(fill.kind === "filled" && fill.creative.id).toBe("pro_unlimited_vocabulary")
    })

    it("今日 3 回見えたカードは飛ばし、同じ位置に出せる次のカードで埋める", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, houseAdViewCounts: { pro_unlimited_passages: 3 }, placement: "home_aside" })

      expect(fill.kind === "filled" && fill.creative.id).toBe("pro_unlimited_vocabulary")
    })

    it("解いた問題の数を自社の枠のカードの選び方に渡す", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, placement: "home_aside", solvedPassageCount: 10 })

      expect(fill.kind === "filled" && fill.creative.id).toBe("pro_detailed_analytics")
    })
  })

  describe("異常系", () => {
    it("位置に出せるカードをすべて閉じていたら埋めず、試した配信元を返す", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, dismissedHouseAdIds: ["pro_unlimited_passages"], placement: "list_inline" })

      expect(fill).toEqual({ kind: "unfilled", tried: ["house"] })
    })

    it("量の案内しか出せない位置で、今日まだ新しい問題を始めていなければ埋めない", () => {
      const fill = resolveAdSlotFill({ ...STARTED_TODAY_CONTEXT, dailyNewPassagesUsed: 0, placement: "list_inline" })

      expect(fill).toEqual({ kind: "unfilled", tried: ["house"] })
    })
  })
})

describe("shouldPlaceListInlineAdAfterRow", () => {
  describe("正常系", () => {
    it("5 行目（0 から数えて 4）の後に置く", () => {
      expect(shouldPlaceListInlineAdAfterRow({ rowCount: 20, rowIndex: 4 })).toBe(true)
    })

    it("5 行目でない行の後には置かない", () => {
      expect(shouldPlaceListInlineAdAfterRow({ rowCount: 20, rowIndex: 3 })).toBe(false)
      expect(shouldPlaceListInlineAdAfterRow({ rowCount: 20, rowIndex: 5 })).toBe(false)
    })
  })

  describe("異常系", () => {
    it("5 行目が一覧の最後の行なら、置かない", () => {
      expect(shouldPlaceListInlineAdAfterRow({ rowCount: 5, rowIndex: 4 })).toBe(false)
    })
  })
})
