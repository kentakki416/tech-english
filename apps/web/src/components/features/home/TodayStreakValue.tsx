"use client"

import { useId, useState } from "react"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"
import { RescueExplanation } from "@/components/features/streak/RescueExplanation"
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
import { IconButton } from "@/components/ui/IconButton"
import { describeRescuesLeft, type StreakRescueRule } from "@/features/streak/streak-rescue"

/**
 * 今日のパネルの連続学習日数の行の値（dd）。連続学習日数と救済の印を出し、救済の上限が 1 以上なら残りを文で出して、
 * 「救済とは」のボタンで救済のしくみの説明を開閉する
 */
export function TodayStreakValue({ current, hasStudiedToday, rescues }: { current: number, hasStudiedToday: boolean, rescues: StreakRescueCount & StreakRescueRule }) {
  const [isExplanationOpen, setIsExplanationOpen] = useState(false)
  const explanationId = useId()

  return (
    <>
      <dd className="ml-auto flex items-center gap-2">
        <StreakIndicator current={current} hasStudiedToday={hasStudiedToday} rescues={rescues} />
        {rescues.max > 0 && (
          <>
            {/**
              * 残りの数は StreakIndicator が読み上げるので、ここは目で見る分だけ
              */}
            <span aria-hidden className="ml-1 text-xs text-fg-muted">{describeRescuesLeft(rescues.available)}</span>
            <IconButton
              aria-controls={isExplanationOpen ? explanationId : undefined}
              aria-expanded={isExplanationOpen}
              label="救済とは"
              size="sm"
              onClick={() => setIsExplanationOpen(isOpen => !isOpen)}
            >
              <svg aria-hidden className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" viewBox="0 0 16 16">
                <circle cx="8" cy="8" r="6.25" />
                <path d="M8 7.25v3.5" />
                <circle cx="8" cy="5" fill="currentColor" r="0.4" />
              </svg>
            </IconButton>
          </>
        )}
      </dd>
      {/**
        * 説明は行の幅いっぱいに出すので、値の dd の中でなく、後ろに別の dd として置く
        */}
      {rescues.max > 0 && isExplanationOpen && (
        <dd className="basis-full pb-1.5">
          <RescueExplanation className="rounded-control bg-select-wash px-3 py-2" earnIntervalDays={rescues.earnIntervalDays} id={explanationId} max={rescues.max} />
        </dd>
      )}
    </>
  )
}
