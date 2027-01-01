import { Fragment } from "react"

import { splitNowrapHyphenWords } from "@/libs/nowrap-hyphen-words"

/**
 * 教材の文を描き、語頭のハイフンとその後ろの英字（`-ing`・`--verbose`）と、数字の間のハイフンの語（節の番号 `13-1`）は、ハイフンの後で行を分けない。文字は変えない
 */
export function LeadingHyphenNowrapText({ text }: { text: string }) {
  // Chrome・Safari はハイフンの後で行を分け、`-ing` が「-」と「ing」、`13-1` が「13-」と「1」の 2 行に分かれて別の語に見えるので、ひとまとまりにする
  return splitNowrapHyphenWords(text).map((part, index) =>
    part.isNowrapWord
      ? <span key={index} className="whitespace-nowrap">{part.text}</span>
      : <Fragment key={index}>{part.text}</Fragment>,
  )
}
