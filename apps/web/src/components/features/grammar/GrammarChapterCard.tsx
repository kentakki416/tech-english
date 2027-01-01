import Link from "next/link"

import { DifficultyBadge } from "@/components/ui/DifficultyBadge"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { ProgressBar } from "@/components/ui/ProgressBar"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { GRAMMAR_LEVEL_DISPLAY, GRAMMAR_SOURCE_LABELS } from "@/features/grammar/grammar-labels"
import type { GrammarChapterCardValue } from "@/features/grammar/grammar-toc"
import { defineClassNames } from "@/libs/class-names"

import { GrammarInlineText } from "./GrammarInlineText"
import { GrammarStateBadge } from "./GrammarStateBadge"
import { LeadingHyphenNowrapText } from "./LeadingHyphenNowrapText"

/**
 * 名前のリンクを after でカード全体に広げるので、リンクの輪は広げた範囲に合わない。輪はカードの外側に出す（「受け直す」は自分に輪を出す）
 */
const CARD_CLASS = defineClassNames(
  "relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface shadow-card transition-[background-color] duration-[160ms] hover:bg-raised has-[h3_a:focus-visible]:outline-2 has-[h3_a:focus-visible]:outline-offset-2 has-[h3_a:focus-visible]:outline-focus",
)

/**
 * カード全体に広げた名前のリンクより前に出し、押すとカードのリンク先（章のトップ）ではなく章末テストへ行く
 */
const RETAKE_LINK_CLASS = defineClassNames(`z-10 rounded-sm text-xs font-bold text-fg underline underline-offset-2 ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`)

const DOOR_CLASS = defineClassNames("relative flex h-24 items-end bg-linear-to-br from-raised to-select-wash px-5 pb-3")

/**
 * 文法の章の一覧に出す章 1 つ分のカード。章の番号・名前・説明・難易度・出典・節の種類の数・所要時間を出し、カードのどこを押しても章のトップへ行かせる。
 * 自分の進みがあれば（completedSectionCount が null でない）、進みのバー・状態の札・章末テストの合格と受け直すリンクも出す
 */
export function GrammarChapterCard({ chapter }: { chapter: GrammarChapterCardValue }) {
  const levelDisplay = GRAMMAR_LEVEL_DISPLAY[chapter.level]
  return (
    <article className={CARD_CLASS}>
      {/* 挿絵が届くまでは章の番号だけを置く */}
      <div aria-hidden className={DOOR_CLASS}>
        <span className="font-display text-5xl leading-none font-black text-fg tabular-nums">{chapter.number}</span>
        {chapter.isLocked && <span className="absolute top-3 right-3 rounded-full bg-select px-2.5 py-0.5 text-xs font-bold text-on-select">PRO</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs text-fg-faint">第 {chapter.number} 章</p>
        <h3 className="mt-1 text-[17px] leading-snug font-bold text-fg">
          <Link className="after:absolute after:inset-0 focus-visible:outline-hidden" href={chapter.href}><LeadingHyphenNowrapText text={chapter.title} /></Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-fg-muted"><GrammarInlineText text={chapter.description} /></p>
        {chapter.isLocked && <p className="mt-1 text-xs text-select">解説は読めます。問題は Pro</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DifficultyBadge label={levelDisplay.label} level={levelDisplay.level} />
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
              {chapter.retakeTest && (
                <>
                  <span className="text-xs font-bold text-fg-muted tabular-nums">章末テスト {chapter.retakeTest.bestScore}</span>
                  <Link aria-label={`第 ${chapter.number} 章の章末テストを受け直す`} className={RETAKE_LINK_CLASS} href={chapter.retakeTest.href}>受け直す</Link>
                </>
              )}
            </p>
          </div>
        )}
      </div>
    </article>
  )
}
