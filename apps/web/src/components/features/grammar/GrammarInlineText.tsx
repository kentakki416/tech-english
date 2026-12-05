import { Fragment } from "react"

import { splitInlineCode } from "@/components/features/passage/passage-text"

import { InkCode } from "./GrammarRuns"

/**
 * 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、そこだけコードの見た目にする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  return splitInlineCode(text).map((part, index) => {
    if (!part.isCode) return <Fragment key={index}>{part.text}</Fragment>
    /**
     * `was rejected` のような 2〜3 語の語句が行の途中で切れると、別々の 2 つのコードに見えるので折り返さない
     */
    return (
      <span key={index} className="whitespace-nowrap">
        {isOnPaper
          ? <InkCode>{part.text}</InkCode>
          : <code className="rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg">{part.text}</code>}
      </span>
    )
  })
}
