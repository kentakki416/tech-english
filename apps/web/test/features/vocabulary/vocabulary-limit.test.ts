import {
  buildReviewLimitNotice,
  buildVocabularyLimitNotices,
  findReviewLimitDetail,
  findVocabularyLimitUpsell,
  listVocabularyRemainingSegments,
  NO_BLOCKING_VOCABULARY_LIMITS,
  shouldShowNextDueDate,
} from "@/features/vocabulary/vocabulary-limit"

/**
 * 上限までの残りが、今日の復習 dailyReviews 枚・カード cards 枚（null は上限なし）のときの usage
 */
const buildUsage = (dailyReviews: number | null, cards: number | null) => ({
  vocabulary_cards: { limit: cards === null ? null : 200, remaining: cards, used: cards === null ? 10 : 200 - cards },
  vocabulary_daily_reviews: { limit: dailyReviews === null ? null : 20, remaining: dailyReviews, used: dailyReviews === null ? 1 : 20 - dailyReviews },
})

describe("buildVocabularyLimitNotices", () => {
  describe("正常系", () => {
    it("1 日の復習の上限で止めていれば、明日また上限の枚数を復習できることを伝える", () => {
      expect(buildVocabularyLimitNotices({ vocabulary_cards: null, vocabulary_daily_reviews: { limit: 20 } }))
        .toEqual([{ heading: "今日の復習は 20 枚まで", message: "明日また 20 枚復習できます。" }])
    })

    it("カードの数の上限で止めていれば、覚えた単語は数えず、復習を続けて覚えた単語になると新しい単語を増やせることを伝える", () => {
      expect(buildVocabularyLimitNotices({ vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: null }))
        .toEqual([{ heading: "単語帳のカードは 200 枚まで", message: "覚えた単語は数えません。復習を続けて覚えた単語になると、新しい単語を増やせます。" }])
    })

    it("両方で止めていれば、1 日の復習の上限 → カードの数の上限の順に並べる", () => {
      const notices = buildVocabularyLimitNotices({ vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: { limit: 20 } })

      expect(notices.map((notice) => notice.heading)).toEqual(["今日の復習は 20 枚まで", "単語帳のカードは 200 枚まで"])
    })

    it("何も止めていなければ（Pro を含む）空", () => {
      expect(buildVocabularyLimitNotices(NO_BLOCKING_VOCABULARY_LIMITS)).toEqual([])
    })
  })
})

describe("findVocabularyLimitUpsell", () => {
  describe("正常系", () => {
    it("カードの数の上限で止めていれば、カードの枚数に上限が無い Pro の案内を返す", () => {
      expect(findVocabularyLimitUpsell({ vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: null })).toEqual({
        feature: "vocabulary_card_limit",
        surface: "vocabulary_limit",
        text: "Pro ならカードの枚数に上限がありません",
      })
    })

    it("1 日の復習の上限で止めていれば、1 日に何枚でも復習できる Pro の案内を返す", () => {
      expect(findVocabularyLimitUpsell({ vocabulary_cards: null, vocabulary_daily_reviews: { limit: 20 } })).toEqual({
        feature: "vocabulary_daily_review_limit",
        surface: "vocabulary_limit",
        text: "Pro なら 1 日に何枚でも復習できます",
      })
    })

    it("両方で止めていれば、カードの数の上限の Pro の案内を 1 つだけ返す", () => {
      expect(findVocabularyLimitUpsell({ vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: { limit: 20 } })?.feature).toBe("vocabulary_card_limit")
    })

    it("何も止めていなければ（Pro と公開記念の期間を含む）null", () => {
      expect(findVocabularyLimitUpsell(NO_BLOCKING_VOCABULARY_LIMITS)).toBeNull()
    })
  })
})

describe("shouldShowNextDueDate", () => {
  describe("正常系", () => {
    it("1 日の復習の上限で今日の復習を明日に回した日は、次の復習の日を出さない", () => {
      expect(shouldShowNextDueDate({ vocabulary_cards: null, vocabulary_daily_reviews: { limit: 20 } })).toBe(false)
    })

    it("カードの数の上限だけなら、次の復習の日を出す", () => {
      expect(shouldShowNextDueDate({ vocabulary_cards: { limit: 200 }, vocabulary_daily_reviews: null })).toBe(true)
    })
  })
})

describe("listVocabularyRemainingSegments", () => {
  describe("正常系", () => {
    it("Free なら、今日の復習とカードの残りの枚数を、折り返してよい区切りごとに分ける（「・」は前の部分の末尾）", () => {
      const segments = listVocabularyRemainingSegments({ usage: buildUsage(15, 50) })

      expect(segments).toEqual(["Free プランの残り：", "今日の復習 あと 15 枚・", "カード あと 50 枚"])
      expect(segments.join("")).toBe("Free プランの残り：今日の復習 あと 15 枚・カード あと 50 枚")
    })

    it("残りが 0 のもの（上限に当たったもの）は出さない", () => {
      expect(listVocabularyRemainingSegments({ usage: buildUsage(1, 0) })).toEqual(["Free プランの残り：", "今日の復習 あと 1 枚"])
    })

    it("Pro と、両方とも残りが 0 なら空", () => {
      expect(listVocabularyRemainingSegments({ usage: buildUsage(null, null) })).toEqual([])
      expect(listVocabularyRemainingSegments({ usage: buildUsage(0, 0) })).toEqual([])
    })
  })
})

describe("findReviewLimitDetail", () => {
  describe("正常系", () => {
    it("カードの数の上限の 403 の本文から details[0] を取り出す", () => {
      const detail = { code: "vocabulary_card_limit", message: "limit", meta: { limit: 200 }, path: [] }

      expect(findReviewLimitDetail({ details: [detail], error: "Vocabulary limit reached", status_code: 403 })).toEqual(detail)
    })
  })

  describe("異常系", () => {
    it.each([
      ["details の無い 403", { error: "Forbidden", status_code: 403 }],
      ["ほかの上限のコード", { details: [{ code: "daily_new_passage_limit", message: "limit", meta: { limit: 2, remaining: 0, resets_at: "2026-10-15T15:00:00.000Z" }, path: [] }], error: "Forbidden", status_code: 403 }],
      ["1 日の復習の上限なのに数え直す時刻が無い", { details: [{ code: "vocabulary_daily_review_limit", message: "limit", meta: { limit: 20 }, path: [] }], error: "Forbidden", status_code: 403 }],
      ["JSON でない本文", undefined],
    ])("%s なら null", (_label, body) => {
      expect(findReviewLimitDetail(body)).toBeNull()
    })
  })
})

describe("buildReviewLimitNotice", () => {
  describe("正常系", () => {
    it("当たった上限のコードで案内を出し分け、文言の数は meta.limit から作る", () => {
      expect(buildReviewLimitNotice({ code: "vocabulary_card_limit", message: "limit", meta: { limit: 150 }, path: [] }).heading).toBe("単語帳のカードは 150 枚まで")
      expect(buildReviewLimitNotice({ code: "vocabulary_daily_review_limit", message: "limit", meta: { limit: 30, resets_at: "2026-10-15T15:00:00.000Z" }, path: [] }))
        .toEqual({ heading: "今日の復習は 30 枚まで", message: "明日また 30 枚復習できます。" })
    })
  })
})
