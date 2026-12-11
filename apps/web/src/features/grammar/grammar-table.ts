import type { GrammarRun } from "@repo/api-schema"

/**
 * 文法の表で、左の列を行の見出し（「形」「例」「意味」など）として読ませるかを返す。見出しの行が 2 列以上で、左上のセルが空のときに true
 */
export const hasRowHeaderColumn = (header: GrammarRun[][]): boolean =>
  header.length > 1 && header[0].every(run => run.text.trim() === "")
