import { render, screen, within } from "@testing-library/react"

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

/**
 * 表の本体の行のうち、行の名前（rowheader）が label で始まる行の、行の名前と各プランの値を返す。行が無ければ throw する
 */
const readBodyRow = (label: string) => {
  const rowHeader = screen.getAllByRole("rowheader").find(header => header.textContent?.startsWith(label))
  const row = rowHeader?.closest("tr")
  if (!rowHeader || !row) throw new Error(`Row not found: ${label}`)
  return { cells: within(row).getAllByRole("cell").map(cell => cell.textContent), header: rowHeader.textContent }
}

describe("PlanComparisonTable", () => {
  describe("正常系", () => {
    it("見出しを表の名前にし、プランの列と、行の名前と各プランの値を読ませる", () => {
      renderTable("free")

      expect(screen.getByRole("table", { name: "Free と Pro のちがい" })).toBeTruthy()
      expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Free今のプラン", "Pro"])
      expect(readBodyRow("新しい問題")).toEqual({ cells: ["1\u00a0日 2\u00a0問まで", "無制限"], header: "新しい問題解き直しと再開は数えません" })
      expect(readBodyRow("単語帳").cells).toEqual(["カード 200\u00a0枚・復習\u00a01\u00a0日 20\u00a0枚まで", "無制限"])
      expect(readBodyRow("文法の問題")).toEqual({ cells: ["Pro の印が無い章", "すべての章"], header: "文法の問題確認問題と章末テスト。解説はどの章も読めます" })
      expect(readBodyRow("読み上げ")).toEqual({ cells: ["等速で全文", "速さの変更・段落ごと・単語の追従"], header: "読み上げ全文の再生はどちらも使えます" })
      expect(readBodyRow("詳しい分析").cells).toEqual(["設問の種類別まで", "タグ別・読む速さ・間違えた設問"])
      expect(readBodyRow("広告").cells).toEqual(["あり", "なし"])
    })

    it("Pro の人は、Pro の列に今のプランの札を付ける", () => {
      renderTable("pro")

      expect(screen.getAllByRole("columnheader").map(header => header.textContent)).toEqual(["Free", "Pro今のプラン"])
    })
  })
})
