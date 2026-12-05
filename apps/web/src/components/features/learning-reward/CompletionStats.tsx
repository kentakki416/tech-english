"use client"

import type { ReactNode } from "react"

import { type CompletionStatFormat, formatCompletionStatValue } from "@/features/learning-reward/completion-stats"
import { defineClassNames } from "@/libs/class-names"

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
 * 札の数（文法の節をもう一度完了したときは 2 つ）にかかわらず、等しい幅で 1 行に並べる
 */
export function CompletionStats({ children, footnote }: { children: ReactNode, footnote: string | null }) {
  return (
    <div>
      <dl className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-3">{children}</dl>
      <p className={`mt-3 text-center text-xs text-fg-muted ${RESERVED_LINE_CLASS}`}>{footnote}</p>
    </div>
  )
}

/**
 * 数は 0 から増えるが、読み上げには数える途中の値を渡さず、最後の値だけを読ませる
 */
export function CompletionStatCard({
  format,
  isPending = false,
  label,
  note,
  suffix = "",
  tone,
  value,
}: {
  format: CompletionStatFormat
  isPending?: boolean
  label: string
  note?: ReactNode
  suffix?: string
  tone: CompletionStatTone
  value: number
}) {
  const shownValue = useCountUp(isPending ? 0 : value)

  return (
    <div className="flex min-w-0 flex-col items-center rounded-card border border-line bg-raised/60 px-2 pt-2.5 pb-3 text-center">
      <dt className={`text-[11px] font-bold ${LABEL_TONE_CLASS[tone]}`}>{label}</dt>
      <dd className={`mt-1 font-display text-[26px] leading-none font-extrabold whitespace-nowrap tabular-nums ${tone === "xp" ? "text-select" : "text-fg"}`}>
        {isPending ? "…" : (
          <>
            <span aria-hidden>{formatCompletionStatValue(format, shownValue)}{suffix}</span>
            <span className="sr-only">{formatCompletionStatValue(format, value)}{suffix}</span>
          </>
        )}
      </dd>
      <dd className={`mt-1.5 text-[11px] text-fg-faint ${RESERVED_LINE_CLASS}`}>{isPending ? "計算しています" : note}</dd>
    </div>
  )
}
