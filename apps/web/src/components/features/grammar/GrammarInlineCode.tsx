import type { ReactNode } from "react"

import { InkCode } from "@/components/ui/InkCode"
import { InlineCodeBox } from "@/components/ui/InlineCodeBox"
import { NowrapHyphenText } from "@/components/ui/NowrapHyphenText"

import { PAPER_MARK_CLASS } from "./paper-mark-class-name"

/**
 * 教材の文の中のコードを描く。isOnPaper なら紙の上の墨色、そうでなければ暗い地のコードにし、isBold ならコードだけを太字に、isHighlighted ならコードだけを例文の学ぶ部分の蛍光ペンで囲む。
 * before・after（コードの直前の開き括弧と直後の閉じ括弧・句読点）はコードと一緒に、コードが行の途中で分かれないように出す。折り方と canHangAfter は InlineCodeBox のとおり
 */
export function GrammarInlineCode({ after, before, canHangAfter = false, isBold = false, isHighlighted = false, isOnPaper, text }: {
  after?: ReactNode
  before?: ReactNode
  canHangAfter?: boolean
  isBold?: boolean
  isHighlighted?: boolean
  isOnPaper: boolean
  text: string
}) {
  const code = isOnPaper
    ? <InkCode>{text}</InkCode>
    : <code className="box-decoration-clone rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg"><NowrapHyphenText text={text} /></code>
  const weightedCode = isBold ? <strong className="font-bold">{code}</strong> : code
  const markedCode = isHighlighted ? <mark className={PAPER_MARK_CLASS}>{weightedCode}</mark> : weightedCode
  return <InlineCodeBox after={after} before={before} canHangAfter={canHangAfter} code={markedCode} text={text} />
}
