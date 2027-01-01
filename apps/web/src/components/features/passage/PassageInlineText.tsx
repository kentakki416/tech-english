import { Fragment } from "react"

import { buildReadingWordAttributes } from "@/components/features/read-aloud/reading-word-attribute"
import { defineClassNames } from "@/libs/class-names"
import { splitInlineCode } from "@/libs/inline-code"

/**
 * 読み上げ中の単語の印。単語のカードを開いた単語（data-active）とは別の見た目にする
 */
export const READING_WORD_CLASS = defineClassNames("bg-primary/15 shadow-[inset_0_-2px_0_var(--color-primary)]")

/**
 * 読解の教材のインラインコードをコードの見た目で表示する。isReading なら読み上げ中の印と読み上げ中の語の属性（READING_WORD_ATTRIBUTE）を付ける
 */
export function PassageInlineCode({ children, isReading = false }: { children: string, isReading?: boolean }) {
  return (
    // コードの書体は上下の寸法が周りの書体と違い、行の高さが周りと同じ比のままだと行の上下にはみ出して、1 行の題を 1px ほど高くするので、行の高さを 1 にする。
    // 地と枠は書体の寸法で描くので、行の高さを変えても見た目は変わらない
    <code
      className={`rounded border border-line px-1 py-px font-code text-[0.82em] leading-none text-fg ${isReading ? READING_WORD_CLASS : "bg-surface"}`}
      {...buildReadingWordAttributes(isReading)}
    >
      {children}
    </code>
  )
}

/**
 * 読解の教材の文（和訳・設問・選択肢・解説・題）を、バッククォートで囲んだインラインコードの部分だけコードの見た目にして表示する
 */
export function PassageInlineText({ text }: { text: string }) {
  return (
    <>
      {splitInlineCode(text).map((part, index) =>
        part.isCode ? <PassageInlineCode key={index}>{part.text}</PassageInlineCode> : <Fragment key={index}>{part.text}</Fragment>,
      )}
    </>
  )
}
