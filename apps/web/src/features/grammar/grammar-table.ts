import type { GrammarRun } from "@repo/api-schema"

/**
 * 文法の表で、左の列を行の見出し（「形」「例」「意味」など）として読ませるかを返す。見出しの行が 2 列以上で、左上のセルが空のときに true
 */
export const hasRowHeaderColumn = (header: GrammarRun[][]): boolean =>
  header.length > 1 && header[0].every(run => run.text.trim() === "")

/**
 * 文法の表を読み上げで見分ける名前を、見出しの行の文字から「表：能動態・受動態」の形で作る。空の見出し（行の見出しの列の左上）は飛ばす
 */
export const buildGrammarTableLabel = (header: GrammarRun[][]): string => {
  const columnTitles = header.map(runs => runs.map(run => run.text).join("").trim()).filter(title => title !== "")
  return columnTitles.length === 0 ? "表" : `表：${columnTitles.join("・")}`
}
