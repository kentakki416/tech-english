import {
  buildReviewLimitNotice,
  buildVocabularyLimitNotices,
  describeVocabularyRemaining,
  findReviewLimitDetail,
  hasReachedVocabularyCardLimit,
  listVocabularyLimitNotices,
  shouldShowNextDueDate,
} from "@/features/vocabulary/vocabulary-limit"

/**
 * Free で、カードが cards 枚・今日答えた復習が reviews 枚のときの usage
 */
const buildFreeUsage = (cards: number, reviews: number) => ({
  vocabulary_cards: { limit: 200, used: cards },
  vocabulary_daily_reviews: { limit: 20, used: reviews },
})

/**
 * Pro（上限なし）で、カードが cards 枚・今日答えた復習が reviews 枚のときの usage
 */
const buildProUsage = (cards: number, reviews: number) => ({
  vocabulary_cards: { limit: null, used: cards },
  vocabulary_daily_reviews: { limit: null, used: reviews },
})

describe("hasReachedVocabularyCardLimit", () => {
  describe("正常系", () => {
    it.each([
      ["Free で上限ちょうど", buildFreeUsage(200, 0), true],
      ["Free で上限の 1 枚手前", buildFreeUsage(199, 0), false],
      ["Pro は何枚でも", buildProUsage(500, 0), false],
    ])("%s なら %s（境界値）", (_label, usage, expected) => {
      expect(hasReachedVocabularyCardLimit({ usage })).toBe(expected)
    })
  })
})

describe("buildVocabularyLimitNotices", () => {
  describe("正常系", () => {
    it("Free で今日の復習が上限で、上限で出せない復習が残っていれば、明日また上限の枚数を復習できることを伝える", () => {
      const notices = buildVocabularyLimitNotices({ due_count: 12, new_count: 0, today_review_count: 0, usage: buildFreeUsage(50, 20) })

      expect(notices).toEqual({ cards: null, dailyReviews: { heading: "今日の復習は 20 枚まで", message: "明日また 20 枚復習できます。" } })
    })

    it("Free でカードが上限で、まだ出ていない単語が残っていれば、今あるカードの復習は続けられることを伝える", () => {
      const notices = buildVocabularyLimitNotices({ due_count: 3, new_count: 40, today_review_count: 3, usage: buildFreeUsage(200, 0) })

      expect(notices.dailyReviews).toBeNull()
      expect(notices.cards).toEqual({ heading: "単語帳のカードは 200 枚まで", message: expect.stringContaining("今あるカードの復習は明日以降も続けられます") })
    })

    it("上限に達していても、止めている復習・まだ出ていない単語が無ければ出さない", () => {
      expect(buildVocabularyLimitNotices({ due_count: 0, new_count: 0, today_review_count: 0, usage: buildFreeUsage(200, 20) })).toEqual({ cards: null, dailyReviews: null })
    })

    it("Pro は出さない", () => {
      expect(buildVocabularyLimitNotices({ due_count: 30, new_count: 40, today_review_count: 30, usage: buildProUsage(300, 40) })).toEqual({ cards: null, dailyReviews: null })
    })

    it("並べるときは 1 日の復習の上限 → カードの数の上限の順で、当たっていないものを除く", () => {
      const notices = buildVocabularyLimitNotices({ due_count: 12, new_count: 40, today_review_count: 0, usage: buildFreeUsage(200, 20) })

      expect(listVocabularyLimitNotices(notices).map((notice) => notice.heading)).toEqual(["今日の復習は 20 枚まで", "単語帳のカードは 200 枚まで"])
    })
  })
})

describe("shouldShowNextDueDate", () => {
  describe("正常系", () => {
    it("1 日の復習の上限で今日の復習を残した日は、次の復習の日を出さない（残した復習が明日出る）", () => {
      expect(shouldShowNextDueDate(buildVocabularyLimitNotices({ due_count: 12, new_count: 0, today_review_count: 0, usage: buildFreeUsage(50, 20) }))).toBe(false)
    })

    it("カードの数の上限だけなら、次の復習の日を出す", () => {
      expect(shouldShowNextDueDate(buildVocabularyLimitNotices({ due_count: 0, new_count: 40, today_review_count: 0, usage: buildFreeUsage(200, 0) }))).toBe(true)
    })
  })
})

describe("describeVocabularyRemaining", () => {
  describe("正常系", () => {
    it("Free なら、今日の復習とカードの残りの枚数を 1 行にする", () => {
      expect(describeVocabularyRemaining({ usage: buildFreeUsage(150, 5) })).toBe("Free プランの残り：今日の復習 あと 15 枚・カード あと 50 枚")
    })

    it("残りが無いもの（上限に当たったもの）は出さない", () => {
      expect(describeVocabularyRemaining({ usage: buildFreeUsage(200, 19) })).toBe("Free プランの残り：今日の復習 あと 1 枚")
    })

    it("Pro と、両方とも上限に当たっていれば null", () => {
      expect(describeVocabularyRemaining({ usage: buildProUsage(10, 1) })).toBeNull()
      expect(describeVocabularyRemaining({ usage: buildFreeUsage(201, 20) })).toBeNull()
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
