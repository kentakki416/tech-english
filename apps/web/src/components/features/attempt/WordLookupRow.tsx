"use client"

import { useId, useState } from "react"

import type { SubmittedAttempt } from "@repo/api-schema"

import { AllMeaningsToggle } from "@/components/features/passage/AllMeaningsToggle"
import { splitDictionarySenses } from "@/components/features/passage/passage-text"

/**
 * 結果の「調べた単語」の 1 行。語句と短い意味（意味が無ければ「―」）、出どころ（文脈か辞書か）を並べる。
 * 英和辞書の意味を短くした単語は、「全部の意味」で辞書の全部の語義に切り替えられる
 */
export function WordLookupRow({ lookup }: { lookup: SubmittedAttempt["word_lookups"][number] }) {
  const [isAllShown, setIsAllShown] = useState(false)
  const sensesId = useId()
  const senses = lookup.meaning_ja !== null && lookup.short_meaning_ja !== lookup.meaning_ja ? splitDictionarySenses(lookup.meaning_ja) : null
  return (
    <li className="flex items-baseline gap-3 py-2.5">
      <span className="w-28 shrink-0 font-reading text-[15px] break-words text-fg">{lookup.surface}</span>
      <div className="min-w-0 flex-1 text-[13px] leading-relaxed text-fg-muted">
        <p hidden={isAllShown}>{lookup.short_meaning_ja ?? "―"}</p>
        {senses && (
          <>
            <ol className="list-decimal space-y-0.5 pl-4 marker:text-fg-faint" hidden={!isAllShown} id={sensesId}>
              {senses.map((sense, index) => <li key={index}>{sense}</li>)}
            </ol>
            <AllMeaningsToggle
              className="mt-0.5 -ml-2.5"
              controlsId={sensesId}
              isExpanded={isAllShown}
              tone="screen"
              onClick={() => setIsAllShown(current => !current)}
            />
          </>
        )}
      </div>
      <span className={`shrink-0 text-[11px] ${lookup.source === "glossary" ? "text-primary" : "text-fg-faint"}`}>
        {lookup.source === "glossary" ? "文脈" : "辞書"}
      </span>
    </li>
  )
}
