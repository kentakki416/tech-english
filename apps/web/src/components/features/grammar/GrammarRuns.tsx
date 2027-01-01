import type { GrammarRun } from "@repo/api-schema"

import { NowrapHyphenText } from "@/components/ui/NowrapHyphenText"
import { attachAdjacentPunctuationToCode } from "@/libs/inline-code"

import { GrammarInlineCode } from "./GrammarInlineCode"

/**
 * 教材の文の連なり（run）を描く。code の run は紙の上のインラインコードに、bold の run は太字にする。
 * コードの直前の開き括弧と直後の閉じ括弧・句読点は、元の run の太さのままコードと同じ箱に入れる。ハイフンの後で折らない語（`-ing`・`13-1` など）は、ハイフンの後で行を分けない
 */
export function GrammarRuns({ runs }: { runs: GrammarRun[] }) {
  const parts = attachAdjacentPunctuationToCode(runs.map(run => ({ bold: run.bold, isCode: run.code, text: run.text })))
  return parts.map((part, index) => {
    if (!part.isCode) return <RunText key={index} isBold={part.bold} text={part.text} />
    return (
      <GrammarInlineCode
        key={index}
        isOnPaper
        after={part.after && <RunText isBold={part.after.bold} text={part.after.text} />}
        before={part.before && <RunText isBold={part.before.bold} text={part.before.text} />}
        isBold={part.bold}
        text={part.text}
      />
    )
  })
}

/**
 * 文の文字を、isBold なら太字で描く。ハイフンの後で折らない語（`-ing`・`13-1` など）は、ハイフンの後で行を分けない
 */
function RunText({ isBold, text }: { isBold: boolean, text: string }) {
  const words = <NowrapHyphenText text={text} />
  return isBold ? <strong className="font-bold">{words}</strong> : words
}
