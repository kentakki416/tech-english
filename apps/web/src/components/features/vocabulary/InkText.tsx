import { Fragment } from "react"

import { attachAdjacentPunctuationToCode, splitInlineCode } from "@/libs/inline-code"

/**
 * text のうちバッククォートで囲んだインラインコードを、紙の上のコードの見た目（生成りの地・墨色）で描き、ほかはそのままの文字で出す。
 * 空白を含むコードは、直前の開き括弧と直後の閉じ括弧・句読点ごと 1 つの箱にし、行に入らなければ箱ごと次の行へ送る
 */
export function InkText({ text }: { text: string }) {
  return (
    <>
      {attachAdjacentPunctuationToCode(splitInlineCode(text)).map((part, index) => {
        if (!part.isCode) return <Fragment key={index}>{part.text}</Fragment>
        const code = (
          // 読解の本文の PassageInlineCode は暗い地の見た目なので、紙のカードでは使わない。
          // 行の高さを 1 にする理由は PassageInlineCode と同じ。斜体の行の中でも、コードは本文のコードと同じく立てる
          <code className="box-decoration-clone rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.84em] leading-none text-ink not-italic">
            {part.text}
          </code>
        )
        // 空白を含むコードを inline-block にする理由は PassageInlineCode と同じ
        if (/\s/.test(part.text)) return <span key={index} className="inline-block max-w-full">{part.before?.text}{code}{part.after?.text}</span>
        return <Fragment key={index}>{part.before?.text}{code}{part.after?.text}</Fragment>
      })}
    </>
  )
}
