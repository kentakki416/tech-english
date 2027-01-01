import { Fragment } from "react"

import { splitInlineCode } from "@/libs/inline-code"

/**
 * text のうちバッククォートで囲んだインラインコードを、紙の上のコードの見た目（生成りの地・墨色）で描き、ほかはそのままの文字で出す
 */
export function InkText({ text }: { text: string }) {
  return (
    <>
      {splitInlineCode(text).map((part, index) =>
        part.isCode ? (
          // 読解の本文の PassageInlineCode は暗い地の見た目なので、紙のカードでは使わない。
          // 行の高さを 1 にする理由は PassageInlineCode と同じ。斜体の行（出典）の中でも、コードは本文のコードと同じく立てる
          <code key={index} className="rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.84em] leading-none text-ink not-italic">
            {part.text}
          </code>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  )
}
