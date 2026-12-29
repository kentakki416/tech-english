import { Fragment } from "react"

import { splitInlineCode } from "@/libs/inline-code"

import { InkCode } from "./GrammarRuns"

/**
 * 教材の文（説明・和訳など）を描き、バッククォートで囲んだ英語をコードの見た目にする。1 語のコードは行の途中で折り返さず、
 * 空白を含む語句は語の間で折り返して、折り返した各行にも地の色と余白を付ける。isOnPaper なら紙の上の墨色のコードにする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  /**
   * 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、バッククォートで分ける
   */
  return splitInlineCode(text).map((part, index) => {
    if (!part.isCode) return <Fragment key={index}>{part.text}</Fragment>
    const code = isOnPaper
      ? <InkCode className="box-decoration-clone">{part.text}</InkCode>
      : <code className="box-decoration-clone rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg">{part.text}</code>
    /**
     * 空白を含む語句を 1 行に留めると、行より長いときに枠からはみ出し、はみ出しを隠す枠では縁で切れて読めないので、語の間で折る
     */
    if (/\s/.test(part.text)) return <Fragment key={index}>{code}</Fragment>
    return <span key={index} className="whitespace-nowrap">{code}</span>
  })
}
