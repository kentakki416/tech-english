import type { GrammarRun } from "@repo/api-schema"

/**
 * 見出しの行の左上が空の表は、左の列を行の見出し（「形」「例」「意味」など）として読ませる
 */
export const hasRowHeaderColumn = (header: GrammarRun[][]): boolean =>
  header.length > 1 && header[0].every(run => run.text.trim() === "")
