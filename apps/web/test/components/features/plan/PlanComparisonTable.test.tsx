import { render, screen } from "@testing-library/react"

import { PlanComparisonTable } from "@/components/features/plan/PlanComparisonTable"

const PLANS = [
  {
    entitlements: {
      can_change_playback_rate: false,
      can_follow_highlight: false,
      can_play_by_paragraph: false,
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
      expect(screen.getByRole("rowheader").textContent).toBe("新しい問題解き直しと再開は数えません")
      expect(screen.getAllByRole("cell").map(cell => cell.textContent)).toEqual(["", "1 日 2 問まで", "無制限"])
    })

    it("Pro の人は、Pro の列に今のプランの札を付ける", () => {
      renderTable("pro")

      expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Free", "Pro今のプラン"])
    })
  })
})
