import { Fragment } from "react"

import { splitInlineCode } from "@/components/features/passage/passage-text"

import { InkCode } from "./GrammarRuns"

/**
 * 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、そこだけコードの見た目にする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  return splitInlineCode(text).map((part, index) => {
    if (!part.isCode) return <Fragment key={index}>{part.text}</Fragment>
    return isOnPaper
      ? <InkCode key={index}>{part.text}</InkCode>
      : <code key={index} className="rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg">{part.text}</code>
  })
}
