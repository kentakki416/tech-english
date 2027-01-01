import { Fragment, type ReactNode } from "react"

import { buildReadingWordAttributes } from "@/components/features/read-aloud/reading-word-attribute"
import { READING_WORD_CLASS } from "@/components/features/read-aloud/reading-word-class-name"
import { InlineCodeBox } from "@/components/ui/InlineCodeBox"
import { NowrapHyphenText } from "@/components/ui/NowrapHyphenText"
import { attachAdjacentPunctuationToCode, splitInlineCode } from "@/libs/inline-code"

import { EVIDENCE_MARK_CLASS } from "./evidence-mark-class-name"

/**
 * 読解の教材のインラインコードをコードの見た目で表示する。isReading なら読み上げ中の印と読み上げ中の語の属性（READING_WORD_ATTRIBUTE）を付ける。
 * isEvidence ならコードだけを本文の根拠の印で囲む。before・after（コードの直前の開き括弧と直後の閉じ括弧・句読点）はコードと一緒に、コードが行の途中で分かれないように出す。
 * 折り方と canHangAfter は InlineCodeBox のとおり
 */
export function PassageInlineCode({ after, before, canHangAfter = false, children, isEvidence = false, isReading = false }: {
  after?: ReactNode
  before?: ReactNode
  canHangAfter?: boolean
  children: string
  isEvidence?: boolean
  isReading?: boolean
}) {
  const code = (
    // 地と枠は行の高さに依らず書体の寸法で描くので、上下の余白と枠を足すと行の下へはみ出し、行の外を切る要素（truncate・line-clamp）の中では下の枠が切れる。
    // 上下の余白を付けずに少し上げて、行の中に収める。行の高さを 1 にするのは、周りと同じ比のままだと行を 1px ほど高くするため
    <code
      className={`box-decoration-clone rounded border border-line px-1 align-[0.1em] font-code text-[0.82em] leading-none text-fg ${isReading ? READING_WORD_CLASS : "bg-surface"}`}
      {...buildReadingWordAttributes(isReading)}
    >
      <NowrapHyphenText text={children} />
    </code>
  )
  return <InlineCodeBox after={after} before={before} canHangAfter={canHangAfter} code={isEvidence ? <mark className={EVIDENCE_MARK_CLASS}>{code}</mark> : code} text={children} />
}

/**
 * 読解の教材の文を、バッククォートで囲んだインラインコードの部分だけコードの見た目にして表示する。
 * canHangAfter なら、英文のコードと直後の句読点を合わせて行をわずかに超えるとき、句読点を行の外へはみ出させる（InlineCodeBox）
 */
export function PassageInlineText({ canHangAfter = false, text }: { canHangAfter?: boolean, text: string }) {
  return attachAdjacentPunctuationToCode(splitInlineCode(text)).map((part, index) =>
    part.isCode
      ? <PassageInlineCode key={index} after={part.after?.text} before={part.before?.text} canHangAfter={canHangAfter}>{part.text}</PassageInlineCode>
      : <Fragment key={index}>{part.text}</Fragment>,
  )
}
