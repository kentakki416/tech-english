import Link from "next/link"

import type { GetGrammarCatalogResponse, GrammarChapter } from "@repo/api-schema"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { GRAMMAR_CHAPTER_STATE_LABELS, GRAMMAR_SECTION_KIND_LABELS } from "@/features/grammar/grammar-labels"
import {
  buildGrammarChapterHref,
  buildGrammarSectionHref,
  buildGrammarTestHref,
  formatGrammarSectionNumber,
  type GrammarSectionState,
  listGrammarChapters,
} from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

import { GrammarKindIcon } from "./GrammarKindIcon"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

const ROW_CLASS = defineClassNames(
  `relative flex min-h-11 gap-2.5 rounded-control px-2.5 py-2 text-sm transition-[color,background-color] duration-[160ms] ${FOCUS_RING_CLASS}`,
)

/**
 * 色だけで示さないよう、いまの節は地・左の線・太字の 3 つで示す
 */
const CURRENT_ROW_CLASS = defineClassNames(
  "bg-raised font-bold text-fg before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-select",
)

const IDLE_ROW_CLASS = defineClassNames("text-fg-muted hover:bg-raised/60 hover:text-fg")

/**
 * 目次の節の状態の印を出す。完了はチェック（読み上げは完了の名前）、途中は途中の文字を出し、まだ始めていない節には何も出さない
 */
function SectionStateMark({ state }: { state: GrammarSectionState }) {
  switch (state) {
  case "completed":
    return (
      <span className="inline-flex shrink-0 items-center pt-0.5 text-primary">
        <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" viewBox="0 0 16 16">
          <path d="m3 8.5 3.2 3L13 4.5" />
        </svg>
        <span className="sr-only">{GRAMMAR_CHAPTER_STATE_LABELS.completed}</span>
      </span>
    )
  case "in_progress":
    return <span className="shrink-0 pt-px text-[12px] font-normal text-fg-muted">{GRAMMAR_CHAPTER_STATE_LABELS.in_progress}</span>
  case "not_started":
    return null
  }
}

/**
 * 章の目次を出す。章の名前・節ごとの番号と名前と種類（読む / 解く。アイコンと文字）と分・章末テスト・ほかの章（開閉）を、それぞれのページへのリンクで並べる。
 * currentKey の節は今の節として示し、sectionStates を渡したときだけ節に完了と途中の印を付ける
 */
export function GrammarToc({
  catalog,
  chapter,
  currentKey,
  sectionStates,
}: {
  catalog: GetGrammarCatalogResponse
  chapter: GrammarChapter
  currentKey: string
  sectionStates?: ReadonlyMap<string, GrammarSectionState>
}) {
  const otherChapters = listGrammarChapters(catalog).filter(candidate => candidate.key !== chapter.key)
  return (
    <nav aria-label={`第 ${chapter.number} 章の目次`} className="px-3 py-5">
      <Link className={`block rounded-control px-2.5 py-1 hover:bg-raised/60 ${FOCUS_RING_CLASS}`} href={buildGrammarChapterHref(chapter.key)}>
        <span className="block text-xs font-bold text-fg-faint">第 {chapter.number} 章</span>
        <span className="mt-1 block text-[15px] leading-normal font-bold text-fg"><LeadingHyphenNowrapText text={chapter.title} /></span>
      </Link>
      <ol className="mt-4 space-y-1">
        {chapter.sections.map(section => {
          const isCurrent = section.key === currentKey
          return (
            <li key={section.key}>
              <Link
                aria-current={isCurrent ? "page" : undefined}
                className={`${ROW_CLASS} ${isCurrent ? CURRENT_ROW_CLASS : IDLE_ROW_CLASS}`}
                href={buildGrammarSectionHref(section.key)}
              >
                {/* 2 桁の章の番号（13-1）は列より広いが、列を広げると名前の列が狭まって名前の折れ方が変わるので、列は広げずに右の隙間へはみ出させる */}
                <span className="w-7 shrink-0 pt-px font-display text-xs leading-5 whitespace-nowrap tabular-nums">{formatGrammarSectionNumber(chapter.number, section.number)}</span>
                {/* 名前の幅を取るため、番号の右に名前、その下に種類と分を並べる */}
                <span className="min-w-0 flex-1">
                  <span className="block leading-5 [word-break:auto-phrase]"><LeadingHyphenNowrapText text={section.title} /></span>
                  <span className="mt-1 flex items-center gap-1 text-xs font-normal text-fg-faint">
                    <GrammarKindIcon kind={section.kind} />
                    {GRAMMAR_SECTION_KIND_LABELS[section.kind].short}
                    <span className="ml-2">{section.minutes} 分</span>
                  </span>
                </span>
                {sectionStates && <SectionStateMark state={sectionStates.get(section.key) ?? "not_started"} />}
              </Link>
            </li>
          )
        })}
        <li>
          <Link className={`${ROW_CLASS} items-center ${IDLE_ROW_CLASS}`} href={buildGrammarTestHref(chapter.key)}>
            <span className="min-w-0 flex-1">章末テスト</span>
            <span className="shrink-0 text-xs text-fg-faint">{chapter.test.exercise_count} 問</span>
          </Link>
        </li>
      </ol>
      {otherChapters.length > 0 && (
        <details className="mt-6 px-2.5">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm text-fg-muted hover:text-fg">ほかの章</summary>
          <ol className="mt-1 space-y-1">
            {otherChapters.map(other => (
              <li key={other.key}>
                <Link className={`flex min-h-11 items-center gap-2 rounded-control text-sm text-fg-muted hover:text-fg ${FOCUS_RING_CLASS}`} href={buildGrammarChapterHref(other.key)}>
                  <span className="w-6 shrink-0 font-display text-xs tabular-nums">{other.number}</span>
                  <LeadingHyphenNowrapText text={other.title} />
                </Link>
              </li>
            ))}
          </ol>
        </details>
      )}
    </nav>
  )
}
