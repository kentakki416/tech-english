import { Fragment } from "react"

import { buildReadingWordAttributes } from "@/components/features/read-aloud/reading-word-attribute"
import { READING_WORD_CLASS } from "@/components/features/read-aloud/reading-word-class-name"
import { attachAdjacentPunctuationToCode, splitInlineCode } from "@/libs/inline-code"

/**
 * 読解の教材のインラインコードをコードの見た目で表示する。isReading なら読み上げ中の印と読み上げ中の語の属性（READING_WORD_ATTRIBUTE）を付ける。
 * before・after（コードの直前の開き括弧と直後の閉じ括弧・句読点）はコードと一緒に出す。空白を含むコードは、前後の約物ごと 1 つの箱にし、
 * 行に入らなければ箱ごと次の行へ送り、1 行より長いときだけ語の間で折り返す（折り返した各行にも地と枠を付ける）
 */
export function PassageInlineCode({ after, before, children, isReading = false }: {
  after?: string
  before?: string
  children: string
  isReading?: boolean
}) {
  const code = (
    // 地と枠は行の高さに依らず書体の寸法で描くので、上下の余白と枠を足すと行の下へはみ出し、行の外を切る要素（truncate・line-clamp）の中では下の枠が切れる。
    // 上下の余白を付けずに少し上げて、行の中に収める。行の高さを 1 にするのは、周りと同じ比のままだと行を 1px ほど高くするため
    <code
      className={`box-decoration-clone rounded border border-line px-1 align-[0.1em] font-code text-[0.82em] leading-none text-fg ${isReading ? READING_WORD_CLASS : "bg-surface"}`}
      {...buildReadingWordAttributes(isReading)}
    >
      {children}
    </code>
  )
  // `DELETE ... RETURNING` のような語句が行末で分かれると別々の 2 つのコードに見えるので、inline-block で丸ごと次の行へ送る。
  // whitespace-nowrap にすると行より長い語句が枠の縁で切れるので、max-w-full で行の幅の中で折り返す。
  // inline-block の前後では句読点の禁則が効かず、「(」が行末に、「).」が行頭に残るので、前後の約物も同じ箱に入れる
  if (/\s/.test(children)) return <span className="inline-block max-w-full">{before}{code}{after}</span>
  return <>{before}{code}{after}</>
}

/**
 * 読解の教材の文を、バッククォートで囲んだインラインコードの部分だけコードの見た目にして表示する
 */
export function PassageInlineText({ text }: { text: string }) {
  return (
    <>
      {attachAdjacentPunctuationToCode(splitInlineCode(text)).map((part, index) =>
        part.isCode
          ? <PassageInlineCode key={index} after={part.after?.text} before={part.before?.text}>{part.text}</PassageInlineCode>
          : <Fragment key={index}>{part.text}</Fragment>,
      )}
    </>
  )
}
