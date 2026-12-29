import { Fragment } from "react"

import { splitInlineCode } from "@/libs/inline-code"

import { InkCode } from "./GrammarRuns"

/**
 * 教材の文（説明・和訳など）を描き、バッククォートで囲んだ英語をコードの見た目にする。コードは行の途中で分けずに、入らなければ次の行へ送る。
 * 空白を含む語句が 1 行より長いときだけ語の間で折り返し、折り返した各行にも地の色と余白を付ける。isOnPaper なら紙の上の墨色のコードにする
 */
export function GrammarInlineText({ isOnPaper = false, text }: { isOnPaper?: boolean, text: string }) {
  /**
   * 教材は Markdown でなく文字のまま届き、英語をバッククォートで囲んでいるので、バッククォートで分ける
   */
  return splitInlineCode(text).map((part, index) => {
    if (!part.isCode) return <Fragment key={index}>{part.text}</Fragment>
    const code = isOnPaper
      ? <InkCode className="box-decoration-clone">{part.text}</InkCode>
      : <code className="box-decoration-clone rounded-[3px] bg-overlay px-1 py-px font-code text-[0.88em] text-fg">{part.text}</code>
    /**
     * `was rejected` のような語句が行末で分かれると別々の 2 つのコードに見えるので、行に入るなら丸ごと次の行へ送る（inline-block）。
     * 折り返さないままだと、行より長い語句がはみ出して枠の縁で切れるので、幅を行までにして中で折り返す
     */
    if (/\s/.test(part.text)) return <span key={index} className="inline-block max-w-full">{code}</span>
    return <span key={index} className="whitespace-nowrap">{code}</span>
  })
}
