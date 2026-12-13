import { buildDismissedHouseAdCookie, parseDismissedHouseAdIds, pickHouseAdCreative } from "@/features/ad/house-ad"

describe("pickHouseAdCreative", () => {
  describe("正常系", () => {
    it("位置に出せるカードのうち、一覧の最初のカードを返す", () => {
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "home_aside" })?.id).toBe("pro_unlimited_passages")
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "grammar_chapter_end" })?.id).toBe("pro_unlimited_vocabulary")
    })

    it("今日閉じたカードは飛ばす", () => {
      expect(pickHouseAdCreative({ dismissedIds: ["pro_unlimited_passages"], placement: "home_aside" })?.id).toBe("pro_unlimited_vocabulary")
    })

    it("ホームの右列は、解いた問題が 10 問以上なら分析の案内を量・単語帳の案内より先に選ぶ", () => {
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "home_aside", solvedPassageCount: 10 })?.id).toBe("pro_detailed_analytics")
      expect(pickHouseAdCreative({ dismissedIds: ["pro_detailed_analytics"], placement: "home_aside", solvedPassageCount: 10 })?.id).toBe("pro_unlimited_passages")
    })
  })

  describe("境界値", () => {
    it("解いた問題が 9 問なら、分析の案内を選ばない", () => {
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "home_aside", solvedPassageCount: 9 })?.id).toBe("pro_unlimited_passages")
    })
  })

  describe("異常系", () => {
    it("位置に出せるカードをすべて閉じていたら null", () => {
      expect(pickHouseAdCreative({ dismissedIds: ["pro_unlimited_vocabulary"], placement: "grammar_chapter_end" })).toBeNull()
    })

    it("解いた問題の数を渡さない位置では、分析の案内を選ばない", () => {
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "home_aside" })?.id).toBe("pro_unlimited_passages")
    })

    it("分析の案内は、ホームの右列のほかの位置には出さない", () => {
      expect(pickHouseAdCreative({ dismissedIds: [], placement: "result_footer", solvedPassageCount: 50 })?.id).toBe("pro_unlimited_passages")
    })
  })
})

describe("parseDismissedHouseAdIds", () => {
  describe("正常系", () => {
    it("`.` でつないだカードの ID を取り出す", () => {
      expect(parseDismissedHouseAdIds("pro_unlimited_passages.pro_unlimited_vocabulary")).toEqual(["pro_unlimited_passages", "pro_unlimited_vocabulary"])
      expect(parseDismissedHouseAdIds("pro_detailed_analytics")).toEqual(["pro_detailed_analytics"])
    })

    it("cookie が無ければ空", () => {
      expect(parseDismissedHouseAdIds(undefined)).toEqual([])
    })
  })

  describe("異常系", () => {
    it("知らない ID・空の ID は捨て、同じ ID は 1 つにする", () => {
      expect(parseDismissedHouseAdIds("<script>..pro_unlimited_passages.pro_unlimited_passages")).toEqual(["pro_unlimited_passages"])
    })
  })
})

describe("buildDismissedHouseAdCookie", () => {
  describe("正常系", () => {
    it("閉じたカードの ID を `.` でつなぎ、端末の時刻の次の 0 時に消える cookie にする", () => {
      const now = new Date(2026, 11, 13, 23, 59)

      expect(buildDismissedHouseAdCookie(["pro_unlimited_passages", "pro_unlimited_vocabulary"], now)).toBe(
        `dismissed_house_ads=pro_unlimited_passages.pro_unlimited_vocabulary; path=/; expires=${new Date(2026, 11, 14).toUTCString()}; samesite=lax`,
      )
    })

    it("同じ ID は 1 つにする", () => {
      expect(buildDismissedHouseAdCookie(["pro_unlimited_passages", "pro_unlimited_passages"], new Date(2026, 11, 13))).toMatch(/^dismissed_house_ads=pro_unlimited_passages;/)
    })
  })
})
