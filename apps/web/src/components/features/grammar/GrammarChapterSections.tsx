import Link from "next/link"

import type { GrammarChapter } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import { buildGrammarSectionHref, formatGrammarSectionNumber, type GrammarSectionState } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { GrammarStateBadge } from "./GrammarStateBadge"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

const ROW_CLASS = defineClassNames(
  `flex min-h-14 items-start gap-3 rounded-control px-3 py-3 transition-[background-color] duration-[160ms] hover:bg-raised sm:px-4 ${FOCUS_RING_CLASS}`,
)

/**
 * 文法の章のトップに、章の節を番号順のリンクの行で並べる。行には節の番号・名前・要約・種類・所要時間を出し、始めた節には状態の札を付ける
 */
export function GrammarChapterSections({ chapter, sectionStates }: { chapter: GrammarChapter, sectionStates: ReadonlyMap<string, GrammarSectionState> }) {
  return (
    <section aria-labelledby="grammar-sections-heading" className="mt-10">
      <h2 className="text-xl font-bold text-fg" id="grammar-sections-heading">節</h2>
      <ol className="mt-3 space-y-1 rounded-card border border-line bg-surface p-1.5">
        {chapter.sections.map(section => {
          const sectionState = sectionStates.get(section.key) ?? "not_started"
          return (
            <li key={section.key}>
              <Link className={ROW_CLASS} href={buildGrammarSectionHref(section.key)}>
                {/* 2 桁の章の番号（13-1）は列より広いが、列を広げると名前の列が狭まって名前の折れ方が変わるので、列は広げずに右の隙間へはみ出させる */}
                <span className="w-8 shrink-0 pt-0.5 font-display text-sm font-bold whitespace-nowrap text-fg-muted tabular-nums">{formatGrammarSectionNumber(chapter.number, section.number)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] leading-snug font-bold text-fg [word-break:auto-phrase]"><LeadingHyphenNowrapText text={section.title} /></span>
                  <span className="mt-1 line-clamp-1 text-sm text-fg-muted"><LeadingHyphenNowrapText text={section.summary} /></span>
                  <span className="mt-1.5 flex items-center gap-1 text-xs text-fg-faint">
                    <GrammarKindIcon kind={section.kind} />
                    {GRAMMAR_SECTION_KIND_LABELS[section.kind].short}
                    <span className="ml-2 tabular-nums">{section.minutes} 分</span>
                  </span>
                </span>
                {/* 全部の行に「未着手」が並ぶと始めた節が目に入りにくいので、まだ始めていない節には札を出さない */}
                {sectionState !== "not_started" && <GrammarStateBadge state={sectionState} />}
              </Link>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
