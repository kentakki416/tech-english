import type { GrammarSentenceDiagram } from "@repo/api-schema"

import { GRAMMAR_ROLE_DISPLAY, type GrammarRoleTone } from "@/features/grammar/grammar-labels"
import { defineClassNames } from "@/libs/class-names"

import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 役割ごとの、キーキャップの形の箱（学習パスのマスと同じ形の言葉）
 */
const BOX_CLASS: Record<GrammarRoleTone, string> = defineClassNames({
  complement: "border-role-complement bg-role-complement/14 shadow-[0_2px_0_var(--color-role-complement)]",
  object: "border-role-object bg-role-object/14 shadow-[0_2px_0_var(--color-role-object)]",
  other: "border-ink-muted bg-ink-muted/10 shadow-[0_2px_0_var(--color-ink-muted)]",
  subject: "border-role-subject bg-role-subject/14 shadow-[0_2px_0_var(--color-role-subject)]",
  verb: "border-role-verb bg-role-verb/14 shadow-[0_2px_0_var(--color-role-verb)]",
})

const LETTER_CLASS: Record<GrammarRoleTone, string> = defineClassNames({
  complement: "bg-role-complement",
  object: "bg-role-object",
  other: "bg-ink-muted",
  subject: "bg-role-subject",
  verb: "bg-role-verb",
})

/**
 * 文を役割（主語・動詞など）ごとの箱に分けて並べ、箱の下に役割の札（文字と日本語の名前）を、最後に図の説明を出す。
 * 札の文字は読み上げず、役割の名前を箱の英語の前に読ませる（「主語 The request」）
 */
export function SentenceDiagram({ figure }: { figure: GrammarSentenceDiagram }) {
  return (
    <figure className="my-8">
      {/* 箱は折り返せるよう HTML で並べる（座標を決めた SVG は 375px で折り返せない） */}
      <ol className="flex flex-wrap items-start gap-x-2.5 gap-y-4">
        {figure.segments.map((segment, index) => {
          const display = GRAMMAR_ROLE_DISPLAY[segment.role]
          return (
            <li key={`${index}-${segment.text}`} className="flex min-w-11 flex-col items-center gap-2">
              <span className={`rounded-[10px] border-[1.5px] px-3 py-1.5 font-reading text-[17px] leading-normal text-ink ${BOX_CLASS[display.tone]}`} lang="en">
                <span className="sr-only" lang="ja">{display.name} </span>
                {segment.text}
              </span>
              <span className="flex max-w-40 items-start gap-1 text-center text-xs leading-normal text-ink">
                {display.letter && (
                  <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-paper ${LETTER_CLASS[display.tone]}`}>
                    {display.letter}
                  </span>
                )}
                <LeadingHyphenNowrapText text={segment.label_ja} />
              </span>
            </li>
          )
        })}
      </ol>
      <figcaption className="mt-5 text-sm leading-[1.8] text-ink"><LeadingHyphenNowrapText text={figure.caption_ja} /></figcaption>
    </figure>
  )
}
