import Link from "next/link"

import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { GRAMMAR_LEVEL_DISPLAY, GRAMMAR_SOURCE_LABELS } from "@/features/grammar/grammar-labels"
import type { GrammarChapterCardValue } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarInlineText"
import { GrammarStateBadge } from "./GrammarStateBadge"

/**
 * 名前のリンクを after でカード全体に広げるので、リンクの輪は広げた範囲に合わない。輪はカードの外側に出す
 */
const CARD_CLASS = defineClassNames(
  "relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-[background-color] duration-[160ms] hover:bg-raised has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-focus",
)

const DOOR_CLASS = defineClassNames("relative flex h-24 items-end bg-linear-to-br from-raised to-select-wash px-5 pb-3")

export function GrammarChapterCard({ chapter }: { chapter: GrammarChapterCardValue }) {
  const level = GRAMMAR_LEVEL_DISPLAY[chapter.level]
  return (
    <article className={CARD_CLASS}>
      {/**
        * 挿絵が届くまでは章の番号だけを置く
        */}
      <div aria-hidden className={DOOR_CLASS}>
        <span className="font-display text-5xl leading-none font-black text-fg tabular-nums">{chapter.number}</span>
        {chapter.isPro && <span className="absolute top-3 right-3 rounded-full bg-select px-2.5 py-0.5 text-xs font-bold text-on-select">PRO</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-fg-faint">第 {chapter.number} 章</p>
        <h3 className="mt-1 text-[17px] leading-snug font-bold text-fg">
          <Link className="after:absolute after:inset-0 focus-visible:outline-hidden" href={chapter.href}>{chapter.title}</Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-fg-muted"><GrammarInlineText text={chapter.description} /></p>
        {chapter.isPro && <p className="mt-1 text-xs text-select">解説は読めます。問題は Pro</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DifficultyBadge label={level.label} level={level.level} />
          {chapter.topSources.map(source => (
            <span key={source} className="inline-flex h-6 items-center rounded-full border border-line-strong px-2.5 text-xs text-fg-muted">{GRAMMAR_SOURCE_LABELS[source]}</span>
          ))}
        </div>
        <p className="mt-3 text-xs text-fg-muted tabular-nums">{chapter.kindCounts}</p>
        <p className="mt-1 text-xs text-fg-muted tabular-nums">{chapter.minutesText}</p>
        {chapter.completedSectionCount !== null && (
          <div className="mt-auto pt-4">
            <div className="flex items-center gap-3">
              <ProgressBar
                className="flex-1"
                label={`第 ${chapter.number} 章の進み具合`}
                size="sm"
                value={chapter.sectionCount > 0 ? chapter.completedSectionCount / chapter.sectionCount : 0}
              />
              <span className="text-xs text-fg-muted tabular-nums">{chapter.completedSectionCount} / {chapter.sectionCount} 節</span>
            </div>
            <p className="mt-3 flex flex-wrap items-center gap-2">
              <GrammarStateBadge state={chapter.state} />
              {chapter.isTestPassed && <span className="text-xs font-bold text-primary">✓ 章末テスト 合格</span>}
              {chapter.isOnlyTestRemaining && <span className="text-xs font-bold text-select">章末テストが残っています</span>}
            </p>
          </div>
        )}
      </div>
    </article>
  )
}
