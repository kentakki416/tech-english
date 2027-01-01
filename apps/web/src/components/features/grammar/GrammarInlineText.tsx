import { attachAdjacentPunctuationToCode, splitInlineCode } from "@/libs/inline-code"

import { GrammarInlineCode } from "./GrammarInlineCode"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 教材の文（説明・和訳など）を描き、バッククォートで囲んだ英語をコードの見た目にする。isOnPaper なら紙の上の墨色のコードにする。
 * コードの直前の開き括弧と直後の閉じ括弧・句読点は、コードと同じ箱に入れる。語頭のハイフンの後（`-|ing`）では行を分けない
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  // 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、バッククォートで分ける
  return attachAdjacentPunctuationToCode(splitInlineCode(text)).map((part, index) =>
    part.isCode
      ? <GrammarInlineCode key={index} after={part.after?.text} before={part.before?.text} isOnPaper={isOnPaper} text={part.text} />
      : <LeadingHyphenNowrapText key={index} text={part.text} />,
  )
}
