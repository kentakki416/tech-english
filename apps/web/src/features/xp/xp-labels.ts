import type { XpBreakdownItemResponse } from "@repo/api-schema"

type XpBreakdownLine = {
  amount: number
  kind: XpBreakdownItemResponse["kind"]
  label: string
}

const XP_AMOUNT_FORMAT = new Intl.NumberFormat("ja-JP")

export const formatXpAmount = (amount: number): string => XP_AMOUNT_FORMAT.format(amount)

const describeXpBreakdownItem = (item: XpBreakdownItemResponse, isFirstGrammarTest: boolean): string => {
  switch (item.kind) {
  case "grammar_section_completed":
    return "節を完了"
  case "grammar_section_correct_answers":
    return `1 回目で正解 ${item.count} 問`
  case "grammar_test_completed":
    return "章末テストを初めて採点"
  case "grammar_test_correct_answers":
    return isFirstGrammarTest ? `正解 ${item.count} 問` : `最高点の更新 ${item.count} 問`
  case "reading_correct_answers":
    return `正解 ${item.count} 問`
  case "reading_first_submission":
    return "初めての問題"
  case "reading_repeat_submission":
    return "解いたことのある問題"
  case "unit_completed":
    return "ユニットを完了"
  case "vocabulary_review":
    return `単語 ${item.count} 枚`
  }
}

/**
 * 0 XP の項目（正解 0 問）は出さない。並びは api の順のまま。
 * 章末テストの正解の XP は最高点の伸びの分で、初めての採点（完了の項目がある）は 0 からの伸びなので、正解の数として名前を付ける
 */
const buildXpBreakdownLines = (breakdown: readonly XpBreakdownItemResponse[]): XpBreakdownLine[] => {
  const isFirstGrammarTest = breakdown.some(item => item.kind === "grammar_test_completed")
  return breakdown
    .filter(item => item.amount > 0)
    .map(item => ({ amount: item.amount, kind: item.kind, label: describeXpBreakdownItem(item, isFirstGrammarTest) }))
}

/**
 * 累計は統計を取れたときだけ括弧で足す
 */
export const describeXpBreakdownSummary = ({
  breakdown,
  total,
}: {
  breakdown: readonly XpBreakdownItemResponse[]
  total: number | null
}): string => {
  const items = buildXpBreakdownLines(breakdown).map(line => `${line.label} +${formatXpAmount(line.amount)}`)
  const earned = items.length > 0 ? items.join("、") : "この回で得た XP はありません"
  return total === null ? earned : `${earned}（累計 ${formatXpAmount(total)} XP）`
}

export const forTesting = { buildXpBreakdownLines }
