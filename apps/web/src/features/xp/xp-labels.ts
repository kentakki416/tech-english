import type { XpBreakdownItemResponse } from "@repo/api-schema"

type XpBreakdownLine = {
  amount: number
  kind: XpBreakdownItemResponse["kind"]
  label: string
}

const XP_AMOUNT_FORMAT = new Intl.NumberFormat("ja-JP")

/**
 * XP の量を、桁を区切った文字（1,234）にする
 */
export const formatXpAmount = (amount: number): string => XP_AMOUNT_FORMAT.format(amount)

/**
 * XP の内訳の 1 項目の名前（「節を完了」「正解 3 問」など）を返す。章末テストの正解の項目は、初めての採点なら「正解 N 問」、受け直しなら「最高点の更新 N 問」
 */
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
 * XP の内訳を、表示する行（名前と XP）にする。0 XP の項目（正解 0 問）は除き、並びは api の順のまま
 */
const buildXpBreakdownLines = (breakdown: readonly XpBreakdownItemResponse[]): XpBreakdownLine[] => {
  /**
   * 章末テストの正解の XP は最高点の伸びの分で、初めての採点（完了の項目がある）は 0 からの伸びなので、正解の数として名前を付ける
   */
  const isFirstGrammarTest = breakdown.some(item => item.kind === "grammar_test_completed")
  return breakdown
    .filter(item => item.amount > 0)
    .map(item => ({ amount: item.amount, kind: item.kind, label: describeXpBreakdownItem(item, isFirstGrammarTest) }))
}

/**
 * 得た XP の内訳を 1 文（「節を完了 +10、正解 3 問 +30（累計 1,234 XP）」）にする。項目が無ければ「この回で得た XP はありません」。
 * 累計は total があるとき（統計を取れたとき）だけ括弧で足す
 */
export const describeXpBreakdownSummary = ({
  breakdown,
  total,
}: {
  breakdown: readonly XpBreakdownItemResponse[]
  total: number | null
}): string => {
  const breakdownTexts = buildXpBreakdownLines(breakdown).map(line => `${line.label} +${formatXpAmount(line.amount)}`)
  const earnedText = breakdownTexts.length > 0 ? breakdownTexts.join("、") : "この回で得た XP はありません"
  /**
   * 括弧の中（「累計」・数・「XP」）は改行しない空白でつなぎ、「XP）」だけや「30 XP）」だけが次の行に落ちないようにする
   */
  return total === null ? earnedText : `${earnedText}（累計\u00a0${formatXpAmount(total)}\u00a0XP）`
}

export const forTesting = { buildXpBreakdownLines }
