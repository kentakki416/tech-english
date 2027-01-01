import type { GetVocabularySessionResponse } from "@repo/api-schema"

import { InkText } from "./InkText"

type VocabularySentence = NonNullable<GetVocabularySessionResponse["cards"][number]["sentence"]>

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
