import { Fragment } from "react"

import { splitInlineCode } from "@/libs/inline-code"

import { GrammarInlineCode } from "./GrammarInlineCode"

/**
 * 教材の文（説明・和訳など）を描き、バッククォートで囲んだ英語をコードの見た目にする。isOnPaper なら紙の上の墨色のコードにする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  // 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、バッククォートで分ける
  return splitInlineCode(text).map((part, index) =>
    part.isCode ? <GrammarInlineCode key={index} isOnPaper={isOnPaper} text={part.text} /> : <Fragment key={index}>{part.text}</Fragment>,
  )
}
