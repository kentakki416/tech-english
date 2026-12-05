import type { GrammarChapter, GrammarSectionSummary } from "@repo/api-schema"

import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import { formatGrammarMinutes } from "@/features/grammar/grammar-toc"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { GrammarTranslationToggle } from "./GrammarTranslationToggle"

export function GrammarSectionHeader({
  chapter,
  section,
  sectionNumber,
}: {
  chapter: GrammarChapter
  section: Pick<GrammarSectionSummary, "kind" | "minutes" | "summary" | "title">
  sectionNumber: string
}) {
  return (
    <header>
      <div className="flex items-start justify-between gap-3">
        <p className="pt-1.5 text-xs leading-5 text-ink-muted">文法 › 第 {chapter.number} 章 {chapter.title}</p>
        <GrammarTranslationToggle />
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
        <span className="rounded-md bg-ink px-2 py-0.5 font-display text-xs font-bold text-paper tabular-nums">{sectionNumber}</span>
        <span className="inline-flex items-center gap-1 font-bold text-ink">
          <GrammarKindIcon kind={section.kind} />
          {GRAMMAR_SECTION_KIND_LABELS[section.kind].long}
        </span>
        <span>{formatGrammarMinutes(section.minutes)}</span>
      </p>
      <h1 className="mt-3 text-[24px] leading-[1.5] font-bold text-ink [word-break:auto-phrase] sm:text-[28px]">{section.title}</h1>
      <p className="mt-3 text-[15px] leading-[1.85] text-ink-muted">{section.summary}</p>
    </header>
  )
}
