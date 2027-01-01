"use client"

import type { ReactNode } from "react"

import { XP_FLIGHT_SOURCE_ATTRIBUTE } from "@/components/features/xp/use-xp-flight"
import { type CompletionStatFormat, formatCompletionStatValue, shouldCountUpStat } from "@/features/learning-reward/completion-stats"
import { defineClassNames } from "@/libs/class-names"

import { useIsCompletionAnimated } from "./completion-motion"
import { COMPLETION_ROW_GAP_CLASS } from "./completion-row-gap-class-name"
import { useCountUp } from "./use-count-up"

export type CompletionStatTone = "correct" | "muted" | "primary" | "xp"

const LABEL_TONE_CLASS: Record<CompletionStatTone, string> = defineClassNames({
  correct: "text-correct",
  muted: "text-fg-muted",
  primary: "text-primary",
  xp: "text-select",
})

/**
 * 札の補足と札の下の 1 行は、中身が無いときも 1 行の高さを取る。中身が後から来ても（ふりかえりの保存の後など）、札と下の物を動かさないため
 */
const RESERVED_LINE_CLASS = defineClassNames("min-h-[1lh]")

/**
 * 幅 360px 未満の窓と高さ 500px 以下の窓では、完了の区画を低い画面に収めるため、札の上下の余白を 8px に詰める
 */
const STAT_CARD_COMPACT_CLASS = defineClassNames("max-[360px]:pt-2 max-[360px]:pb-2 short-window:pt-2 short-window:pb-2")

/**
 * 札は 240ms から 120ms ずつずらして出し、出た所から数える。内訳の行は 3 つの札が数え始めた後に出す
 */
const FIRST_CARD_DELAY_MS = 240
const CARD_STAGGER_MS = 120
const FOOTNOTE_DELAY_MS = 760

/**
 * 得たものの札（CompletionStatCard）を、札の数（文法の節をもう一度完了したときは 2 つ）にかかわらず等しい幅で 1 行に並べ、下に内訳の 1 行（footnote）を出す
 */
export function CompletionStats({ children, footnote }: { children: ReactNode, footnote: string | null }) {
  return (
    <div>
      <dl className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">{children}</dl>
      <p className={`text-center text-xs text-fg-muted [word-break:auto-phrase] motion-safe:animate-completion-rise ${COMPLETION_ROW_GAP_CLASS} ${RESERVED_LINE_CLASS}`} style={{ animationDelay: `${FOOTNOTE_DELAY_MS}ms` }}>{footnote}</p>
    </div>
  )
}

/**
 * 得たもの 1 つの札（名前・値・補足）を出す。動かすときは値を 0 から数え上げて見せ、計算中（isPending）は値の代わりに「…」と「計算しています」を出す
 */
export function CompletionStatCard({
  format,
  isPending = false,
  label,
  note,
  order,
  suffix = "",
  tone,
  value,
}: {
  format: CompletionStatFormat
  isPending?: boolean
  label: string
  note?: ReactNode
  /**
   * 左から何番目の札か（0 から）。出る時刻をずらす
   */
  order: number
  suffix?: string
  tone: CompletionStatTone
  value: number
}) {
  const isAnimated = useIsCompletionAnimated()
  const delayMs = FIRST_CARD_DELAY_MS + order * CARD_STAGGER_MS
  const shownValue = useCountUp(isPending ? 0 : value, { delayMs, isAnimated: isAnimated && shouldCountUpStat(format) })

  return (
    <div
      className={`flex min-w-0 flex-col items-center rounded-card border border-line bg-raised/60 px-2 pt-2.5 pb-3 text-center shadow-slab motion-safe:animate-completion-rise ${STAT_CARD_COMPACT_CLASS}`}
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <dt className={`text-[11px] font-bold [word-break:auto-phrase] ${LABEL_TONE_CLASS[tone]}`}>{label}</dt>
      <dd
        className={`mt-1 font-display text-[26px] leading-none font-extrabold whitespace-nowrap tabular-nums ${tone === "xp" ? "text-select" : "text-fg"}`}
        {...(format === "xp" ? { [XP_FLIGHT_SOURCE_ATTRIBUTE]: "" } : {})}
      >
        {isPending ? "…" : (
          <>
            {/**
              * 数は 0 から増えるが、読み上げには数える途中の値を渡さず、最後の値だけを読ませる
              */}
            <span aria-hidden>{formatCompletionStatValue(format, shownValue)}{suffix}</span>
            <span className="sr-only">{formatCompletionStatValue(format, value)}{suffix}</span>
          </>
        )}
      </dd>
      <dd className={`mt-1.5 text-[11px] text-fg-faint ${RESERVED_LINE_CLASS}`}>{isPending ? "計算しています" : note}</dd>
    </div>
  )
}
