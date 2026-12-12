import { render, screen } from "@testing-library/react"

import { PlanComparisonTable } from "@/components/features/plan/PlanComparisonTable"

const PLANS = [
  {
    entitlements: {
      can_change_playback_rate: false,
      can_follow_highlight: false,
      can_play_by_paragraph: false,
      can_practice_all_grammar_chapters: false,
      can_see_detailed_analytics: false,
      daily_new_passage_limit: 2,
      should_show_ads: true,
      vocabulary_card_limit: 200,
      vocabulary_daily_review_limit: 20,
    },
    plan: "free" as const,
  },
  {
    entitlements: {
      can_change_playback_rate: true,
      can_follow_highlight: true,
      can_play_by_paragraph: true,
      can_practice_all_grammar_chapters: true,
      can_see_detailed_analytics: true,
      daily_new_passage_limit: null,
      should_show_ads: false,
      vocabulary_card_limit: null,
      vocabulary_daily_review_limit: null,
    },
    plan: "pro" as const,
  },
]

/**
 * 見出しを名前にした比較の表を、今のプランを currentPlan にして描く
 */
const renderTable = (currentPlan: "free" | "pro") => render(
  <>
    <h2 id="comparison-heading">Free と Pro のちがい</h2>
    <PlanComparisonTable currentPlan={currentPlan} labelledBy="comparison-heading" plans={PLANS} />
  </>,
)

describe("PlanComparisonTable", () => {
  describe("正常系", () => {
    it("見出しを表の名前にし、プランの列と、行の名前と各プランの値を読ませる", () => {
      renderTable("free")

      expect(screen.getByRole("table", { name: "Free と Pro のちがい" })).toBeTruthy()
      expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Free今のプラン", "Pro"])
      expect(screen.getAllByRole("rowheader").map(header => header.textContent)).toEqual([
        "新しい問題解き直しと再開は数えません",
        "文法の問題確認問題と章末テスト。解説はどの章も読めます",
        "読み上げ全文の再生はどちらも使えます",
      ])
      expect(screen.getAllByRole("cell").map(cell => cell.textContent)).toEqual([
        "",
        "1 日 2 問まで",
        "無制限",
        "Pro の印が無い章",
        "すべての章",
        "等速で全文",
        "速さの変更・段落ごと・単語の追従",
      ])
    })

    it("Pro の人は、Pro の列に今のプランの札を付ける", () => {
      renderTable("pro")

      expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Free", "Pro今のプラン"])
    })
  })
})
