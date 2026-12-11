import { Fragment } from "react"

import type { GetVocabularySessionResponse } from "@repo/api-schema"

import { splitInlineCode } from "@/components/features/passage/passage-text"

type VocabularySentence = NonNullable<GetVocabularySessionResponse["cards"][number]["sentence"]>

/**
 * text のうちバッククォートで囲んだインラインコードを、紙の上のコードの見た目（生成りの地・墨色）で描き、ほかはそのままの文字で出す
 */
function InkText({ text }: { text: string }) {
  return (
    <>
      {splitInlineCode(text).map((part, index) =>
        part.isCode ? (
          /**
           * 本文の InlineCode は暗い地の見た目なので、紙のカードでは使わない
           */
          <code key={index} className="rounded-[3px] bg-paper-edge/60 px-1 py-px font-code text-[0.84em] text-ink">
            {part.text}
          </code>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  )
}

/**
 * 単語カードの例文を出し、単語の出てきた範囲（highlight_start〜highlight_end）に蛍光ペンの印を付ける。isPlaying の間は印を光らせ、isGlowInset なら光を内側に出す
 */
export function SentenceText({
  className = "",
  isGlowInset = false,
  isPlaying = false,
  sentence,
}: {
  className?: string
  /**
   * 行数で切る（overflow: hidden の）ところでは外側の光が切れるので、光を内側に出す
   */
  isGlowInset?: boolean
  isPlaying?: boolean
  sentence: VocabularySentence
}) {
  return (
    <p className={`font-reading leading-relaxed ${className}`}>
      <InkText text={sentence.text.slice(0, sentence.highlight_start)} />
      <mark
        className={`rounded-[2px] bg-transparent bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_92%,transparent_92%)] px-0.5 text-ink ${
          isPlaying ? (isGlowInset ? "motion-safe:animate-highlight-glow-inset" : "motion-safe:animate-highlight-glow") : ""
        }`}
      >
        <InkText text={sentence.text.slice(sentence.highlight_start, sentence.highlight_end)} />
      </mark>
      <InkText text={sentence.text.slice(sentence.highlight_end)} />
    </p>
  )
}
