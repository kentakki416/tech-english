import { Fragment } from "react"

import { splitInlineCode } from "@/components/features/passage/passage-text"

/**
 * 章の説明は Markdown でなく文字のまま届き、`is called` のような英語をバッククォートで囲んでいるので、そこだけコードの見た目にする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  return (
    <>
      {splitInlineCode(text).map((part, index) =>
        part.isCode ? (
          <code key={index} className={`rounded-[3px] px-1 py-px font-code text-[0.88em] whitespace-nowrap ${isOnPaper ? "bg-paper-edge/60 text-ink" : "bg-overlay text-fg"}`}>
            {part.text}
          </code>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  )
}
