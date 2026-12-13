import {
  buildDismissedHouseAdCookie,
  buildHouseAdViewCookie,
  forTesting,
  parseDismissedHouseAdIds,
  parseHouseAdViewCounts,
  pickHouseAdCreative,
} from "@/features/ad/house-ad"

const { parseIdCountPairs } = forTesting

type PickHouseAdArgs = Parameters<typeof pickHouseAdCreative>[0]

/**
 * 今日新しい問題を 1 問始め、閉じたカードも見えたカードも無い端末を基に、args で差し替えた状態で選んだカードの ID を返す。選べなければ null
 */
const pickHouseAdId = (args: Partial<PickHouseAdArgs> & Pick<PickHouseAdArgs, "placement">): string | null =>
  pickHouseAdCreative({ dailyNewPassagesUsed: 1, dismissedIds: [], viewCounts: {}, ...args })?.id ?? null

describe("pickHouseAdCreative", () => {
  describe("正常系", () => {
    it("位置に出せるカードのうち、一覧の最初のカードを返す", () => {
      expect(pickHouseAdId({ placement: "home_aside" })).toBe("pro_unlimited_passages")
      expect(pickHouseAdId({ placement: "grammar_chapter_end" })).toBe("pro_unlimited_vocabulary")
    })

    it("今日閉じたカードは飛ばす", () => {
      expect(pickHouseAdId({ dismissedIds: ["pro_unlimited_passages"], placement: "home_aside" })).toBe("pro_unlimited_vocabulary")
    })

    it("今日 3 回見えたカードは飛ばし、2 回までなら選ぶ", () => {
      expect(pickHouseAdId({ placement: "home_aside", viewCounts: { pro_unlimited_passages: 3 } })).toBe("pro_unlimited_vocabulary")
      expect(pickHouseAdId({ placement: "home_aside", viewCounts: { pro_unlimited_passages: 2 } })).toBe("pro_unlimited_passages")
    })

    it("今日まだ新しい問題を始めていなければ、量の案内を飛ばす", () => {
      expect(pickHouseAdId({ dailyNewPassagesUsed: 0, placement: "home_aside" })).toBe("pro_unlimited_vocabulary")
      expect(pickHouseAdId({ dailyNewPassagesUsed: 0, placement: "result_footer" })).toBe("pro_unlimited_vocabulary")
    })

    it("ホームの右列は、解いた問題が 10 問以上なら分析の案内を量・単語帳の案内より先に選ぶ", () => {
      expect(pickHouseAdId({ placement: "home_aside", solvedPassageCount: 10 })).toBe("pro_detailed_analytics")
      expect(pickHouseAdId({ dismissedIds: ["pro_detailed_analytics"], placement: "home_aside", solvedPassageCount: 10 })).toBe("pro_unlimited_passages")
    })
  })

  describe("境界値", () => {
    it("解いた問題が 9 問なら、分析の案内を選ばない", () => {
      expect(pickHouseAdId({ placement: "home_aside", solvedPassageCount: 9 })).toBe("pro_unlimited_passages")
    })
  })

  describe("異常系", () => {
    it("位置に出せるカードをすべて閉じていたら null", () => {
      expect(pickHouseAdId({ dismissedIds: ["pro_unlimited_vocabulary"], placement: "grammar_chapter_end" })).toBeNull()
    })

    it("位置に出せるカードがすべて今日 3 回見えていたら null", () => {
      expect(pickHouseAdId({ placement: "home_aside", viewCounts: { pro_unlimited_passages: 3, pro_unlimited_vocabulary: 4 } })).toBeNull()
    })

    it("量の案内しか出せない位置では、今日まだ新しい問題を始めていなければ null", () => {
      expect(pickHouseAdId({ dailyNewPassagesUsed: 0, placement: "list_inline" })).toBeNull()
    })

    it("解いた問題の数を渡さない位置では、分析の案内を選ばない", () => {
      expect(pickHouseAdId({ placement: "home_aside" })).toBe("pro_unlimited_passages")
    })

    it("分析の案内は、ホームの右列のほかの位置には出さない", () => {
      expect(pickHouseAdId({ placement: "result_footer", solvedPassageCount: 50 })).toBe("pro_unlimited_passages")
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

describe("parseHouseAdViewCounts", () => {
  describe("正常系", () => {
    it("`.` でつないだ `ID:回数` から、カードごとの回数を取り出す", () => {
      expect(parseHouseAdViewCounts("pro_unlimited_passages:2.pro_unlimited_vocabulary:3")).toEqual({ pro_unlimited_passages: 2, pro_unlimited_vocabulary: 3 })
    })

    it("cookie が無ければ空", () => {
      expect(parseHouseAdViewCounts(undefined)).toEqual({})
    })
  })

  describe("異常系", () => {
    it("知らない ID と、回数の読めない項目は捨てる", () => {
      expect(parseHouseAdViewCounts("unknown:1.pro_unlimited_passages:x.pro_unlimited_vocabulary.pro_unlimited_passages:1:2.pro_unlimited_vocabulary:1")).toEqual({ pro_unlimited_vocabulary: 1 })
    })
  })
})

describe("parseIdCountPairs", () => {
  describe("正常系", () => {
    it("`-` を含む ID も、ID と回数の組として取り出す", () => {
      expect(parseIdCountPairs("pro-card:2.pro_card:1")).toEqual([["pro-card", 2], ["pro_card", 1]])
    })
  })

  describe("異常系", () => {
    it("回数の読めない項目と空の項目は捨てる", () => {
      expect(parseIdCountPairs("pro-card:x..pro-card.pro-card:1:2.pro_card:3")).toEqual([["pro_card", 3]])
    })
  })
})

describe("buildHouseAdViewCookie", () => {
  describe("正常系", () => {
    it("カードごとの回数を `ID:回数` にして `.` でつなぎ、端末の時刻の次の 0 時に消える cookie にする", () => {
      const now = new Date(2026, 11, 13, 23, 59)

      expect(buildHouseAdViewCookie({ pro_unlimited_passages: 2, pro_unlimited_vocabulary: 1 }, now)).toBe(
        `house_ad_views=pro_unlimited_passages:2.pro_unlimited_vocabulary:1; path=/; expires=${new Date(2026, 11, 14).toUTCString()}; samesite=lax`,
      )
    })
  })
})
