import { pickReadAloudEntitlements } from "@/features/read-aloud/read-aloud-entitlements"

describe("pickReadAloudEntitlements", () => {
  describe("正常系", () => {
    it("api のできることから、読み上げの項目だけを取り出す", () => {
      expect(pickReadAloudEntitlements({
        can_change_playback_rate: true,
        can_follow_highlight: false,
        can_play_by_paragraph: true,
        can_practice_all_grammar_chapters: true,
        can_see_detailed_analytics: true,
        daily_new_passage_limit: null,
        should_show_ads: false,
        vocabulary_card_limit: null,
        vocabulary_daily_review_limit: null,
      })).toEqual({ can_change_playback_rate: true, can_follow_highlight: false, can_play_by_paragraph: true })
    })
  })

  describe("異常系", () => {
    it("プランを読めなかったときは、どれも使えないことにする", () => {
      expect(pickReadAloudEntitlements(null)).toEqual({ can_change_playback_rate: false, can_follow_highlight: false, can_play_by_paragraph: false })
    })
  })
})
