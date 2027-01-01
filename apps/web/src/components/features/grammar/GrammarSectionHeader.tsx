import Link from "next/link"

import type { GrammarChapter, GrammarSectionSummary } from "@repo/api-schema"

import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import { buildGrammarChapterHref, formatGrammarChapterLabel, formatGrammarMinutes } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"
import { TILE_ENTER_MORPH_PROPS } from "@/libs/page-transition"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { GrammarTranslationToggle } from "./GrammarTranslationToggle"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 紙の上では既定の輪の色（focus）が地に紛れるので、和訳の切り替えと同じ墨色の輪にする
 */
const CRUMB_LINK_CLASS = defineClassNames(
  `rounded-sm underline-offset-2 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${TAP_TARGET_CLASS}`,
)

/**
 * 文法の節の見出し。パンくず（文法・章）と和訳の切り替え、節の番号・種類・所要時間、節の名前と要約を出す
 */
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
        <nav aria-label="パンくず" className="pt-1.5 text-xs leading-5 text-ink-muted">
          <Link className={CRUMB_LINK_CLASS} href="/grammar">文法</Link>
          <span aria-hidden className="mx-1.5">›</span>
          <Link className={CRUMB_LINK_CLASS} href={buildGrammarChapterHref(chapter.key)}><LeadingHyphenNowrapText text={formatGrammarChapterLabel(chapter)} /></Link>
        </nav>
        <GrammarTranslationToggle />
      </div>
      {/* ホームの次の 1 マスのカードから入ったときに、カードが広がって形を変える先（節の番号・種類・目安の分と見出し） */}
      <div className="mt-4" {...TILE_ENTER_MORPH_PROPS}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span className="rounded-md bg-ink px-2 py-0.5 font-display text-xs font-bold text-paper tabular-nums">{sectionNumber}</span>
          <span className="inline-flex items-center gap-1 font-bold text-ink">
            <GrammarKindIcon kind={section.kind} />
            {GRAMMAR_SECTION_KIND_LABELS[section.kind].long}
          </span>
          <span>{formatGrammarMinutes(section.minutes)}</span>
        </p>
        <h1 className="mt-3 text-[24px] leading-[1.5] font-bold text-ink sm:text-[28px]"><LeadingHyphenNowrapText text={section.title} /></h1>
      </div>
      <p className="mt-3 text-[15px] leading-[1.85] text-ink-muted"><LeadingHyphenNowrapText text={section.summary} /></p>
    </header>
  )
}
