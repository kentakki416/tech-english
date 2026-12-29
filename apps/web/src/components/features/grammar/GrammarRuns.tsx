import { Fragment } from "react"

import type { GrammarRun } from "@repo/api-schema"

/**
 * 紙の上に出すインラインコードを、生成りの地・墨色の文字で描く
 */
export function InkCode({ children, className = "" }: { children: string, className?: string }) {
  return <code className={`rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.88em] text-ink ${className}`}>{children}</code>
}

/**
 * 教材の文の連なり（run）を描く。code の run はインラインコードに、bold の run は太字にする
 */
export function GrammarRuns({ runs }: { runs: GrammarRun[] }) {
  return runs.map((run, index) => {
    const content = run.code ? <InkCode>{run.text}</InkCode> : run.text
    return run.bold ? <strong key={index} className="font-bold">{content}</strong> : <Fragment key={index}>{content}</Fragment>
  })
}
