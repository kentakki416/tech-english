import { Fragment } from "react"

import { splitLeadingHyphenWords } from "@/libs/leading-hyphen"

/**
 * 教材の文を描き、語頭のハイフンとその後ろの英字（`-ing`・`--verbose`）は、ハイフンの後で行を分けない。文字は変えない
 */
export function LeadingHyphenNowrapText({ text }: { text: string }) {
  // Chrome・Safari は語頭のハイフンの後でも行を分け、`-ing` が「-」と「ing」の 2 行に分かれて別の語に見えるので、ひとまとまりにする
  return splitLeadingHyphenWords(text).map((part, index) =>
    part.isLeadingHyphenWord
      ? <span key={index} className="whitespace-nowrap">{part.text}</span>
      : <Fragment key={index}>{part.text}</Fragment>,
  )
}
