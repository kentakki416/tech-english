import { Fragment } from "react"

import type { GrammarRun } from "@repo/api-schema"

import { splitInlineCode } from "@/components/features/passage/passage-text"

/**
 * 紙の上のインラインコード（生成りの地・墨色）。本文の暗い地のコードの見た目は紙の上で使わない
 */
function InkCode({ children }: { children: string }) {
  return <code className="rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.88em] text-ink">{children}</code>
}

export function GrammarRuns({ runs }: { runs: GrammarRun[] }) {
  return runs.map((run, index) => {
    if (run.code) return <InkCode key={index}>{run.text}</InkCode>
    if (run.bold) return <strong key={index} className="font-bold">{run.text}</strong>
    return <Fragment key={index}>{run.text}</Fragment>
  })
}

/**
 * 教材はバッククォートでコードを書くので、その部分を InkCode で描く
 */
export function GrammarInlineText({ text }: { text: string }) {
  return splitInlineCode(text).map((part, index) =>
    part.isCode ? <InkCode key={index}>{part.text}</InkCode> : <Fragment key={index}>{part.text}</Fragment>,
  )
}
