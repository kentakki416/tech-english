import { Fragment } from "react"

import type { GrammarRun } from "@repo/api-schema"

import { GrammarInlineCode } from "./GrammarInlineCode"

/**
 * 教材の文の連なり（run）を描く。code の run は紙の上のインラインコードに、bold の run は太字にする
 */
export function GrammarRuns({ runs }: { runs: GrammarRun[] }) {
  return runs.map((run, index) => {
    const content = run.code ? <GrammarInlineCode isOnPaper text={run.text} /> : run.text
    return run.bold ? <strong key={index} className="font-bold">{content}</strong> : <Fragment key={index}>{content}</Fragment>
  })
}
