"use client"

import { useId, useState } from "react"

import type { GetVocabularySessionResponse } from "@repo/api-schema"

import { AllMeaningsToggle } from "@/components/features/passage/AllMeaningsToggle"
import { splitDictionarySenses } from "@/components/features/passage/passage-text"
import { describeMeaningSource } from "@/features/vocabulary/vocabulary-session"

type CardMeaningWord = Pick<GetVocabularySessionResponse["cards"][number], "meaning_ja" | "meaning_source" | "note_ja" | "short_meaning_ja">

/**
 * 紙の上に、単語の短い意味と補足、意味の出どころ（この文での意味か英和辞書か）を並べる。英和辞書の意味を短くした単語は、
 * 「全部の意味」で辞書の全部の語義に切り替えられる。意味と補足は残りの高さに伸びる（flex-1）ので、親が縦の flex なら出どころは下端に付き、
 * 親の高さが決まっていれば全部の語義はその中でスクロールする
 */
export function CardMeaning({ word }: { word: CardMeaningWord }) {
  const [isAllShown, setIsAllShown] = useState(false)
  const sensesId = useId()
  const isShortened = word.short_meaning_ja !== word.meaning_ja
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col">
        <div hidden={isAllShown}>
          <p className="text-[19px] leading-snug font-semibold text-ink [word-break:auto-phrase] sm:text-[22px]">{word.short_meaning_ja}</p>
          {word.note_ja && <p className="mt-3 border-l-2 border-ink-primary/40 pl-3 text-[13px] leading-relaxed text-ink-muted">{word.note_ja}</p>}
        </div>
        {isShortened && (
          <ol
            className="min-h-0 flex-1 list-decimal space-y-1 overflow-y-auto pl-5 text-[15px] leading-relaxed text-ink marker:text-ink-faint"
            hidden={!isAllShown}
            id={sensesId}
          >
            {splitDictionarySenses(word.meaning_ja).map((sense, index) => <li key={index}>{sense}</li>)}
          </ol>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
          <span className={`size-1.5 rounded-full ${word.meaning_source === "dictionary" ? "bg-ink-faint" : "bg-primary"}`} />
          {describeMeaningSource(word.meaning_source)}
        </p>
        {isShortened && (
          <AllMeaningsToggle
            className="-mr-2.5"
            controlsId={sensesId}
            isExpanded={isAllShown}
            tone="paper"
            onClick={(event) => {
              /**
               * カードのクリック（めくる）と重ならないよう、クリックの伝播を止める
               */
              event.stopPropagation()
              setIsAllShown(current => !current)
            }}
          />
        )}
      </div>
    </>
  )
}
