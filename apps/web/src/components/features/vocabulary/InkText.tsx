import { Fragment } from "react"

import { InkCode } from "@/components/ui/InkCode"
import { InlineCodeBox } from "@/components/ui/InlineCodeBox"
import { attachAdjacentPunctuationToCode, splitInlineCode } from "@/libs/inline-code"

/**
 * text のうちバッククォートで囲んだインラインコードを、紙の上のコードの見た目（生成りの地・墨色）で描き、ほかはそのままの文字で出す。
 * コードの直前の開き括弧と直後の閉じ括弧・句読点は、コードと一緒に、コードが行の途中で分かれないように出す（折り方は InlineCodeBox のとおり）
 */
export function InkText({ text }: { text: string }) {
  return attachAdjacentPunctuationToCode(splitInlineCode(text)).map((part, index) =>
    part.isCode
      ? <InlineCodeBox key={index} after={part.after?.text} before={part.before?.text} code={<InkCode>{part.text}</InkCode>} text={part.text} />
      : <Fragment key={index}>{part.text}</Fragment>,
  )
}
