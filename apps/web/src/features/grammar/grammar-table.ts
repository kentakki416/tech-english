import type { GrammarBlock, GrammarRun } from "@repo/api-schema"

import { formatScrollRegionLabel } from "@/libs/format"

/**
 * 文法の表で、左の列を行の見出し（「形」「例」「意味」など）として読ませるかを返す。見出しの行が 2 列以上で、左上のセルが空のときに true
 */
export const hasRowHeaderColumn = (header: GrammarRun[][]): boolean =>
  header.length > 1 && header[0].every(run => run.text.trim() === "")

/**
 * 文法の節の本文のブロックごとに、その位置からいちばん近い前の見出し（h2・h3 のどちらでも）の文字を、blocks と同じ順に返す。
 * 見出しのブロックはその見出しの文字、最初の見出しより前のブロックは undefined にする
 */
export const listSectionHeadings = (blocks: GrammarBlock[]): (string | undefined)[] => {
  let sectionHeading: string | undefined
  return blocks.map(block => {
    if (block.type === "heading") sectionHeading = block.text
    return sectionHeading
  })
}

/**
 * 文法の表を読み上げで見分ける名前を、表の前の見出し（sectionHeading）と見出しの行の文字から「表：may の 2 つの意味・意味・例・訳」の形で作る。
 * 空の見出し（行の見出しの列の左上）は飛ばし、sectionHeading が無ければ見出しの行の文字だけにする
 */
export const buildGrammarTableLabel = (header: GrammarRun[][], sectionHeading: string | undefined): string =>
  formatScrollRegionLabel("表", [sectionHeading ?? "", ...header.map(runs => runs.map(run => run.text).join(""))])
