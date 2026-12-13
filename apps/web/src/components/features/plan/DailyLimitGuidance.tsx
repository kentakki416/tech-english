"use client"

import { useEffect, useId, useRef } from "react"

import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { ButtonLink } from "@/components/ui/Button"
import { buildDailyLimitReaction } from "@/features/plan/daily-limit-guidance"
import { DAILY_LIMIT_UPSELL } from "@/features/plan/pro-upsell"

import { ProUpsellLink } from "./ProUpsellLink"

/**
 * Free の 1 日の上限（limit 問）に当たったときの案内。励ますルミと、明日また解けること、無料でできる復習（解いた問題・単語帳）、Pro の案内の順に出す。
 * shouldMoveFocus なら、出たときにフォーカスを見出しへ移す
 */
export function DailyLimitGuidance({ limit, shouldMoveFocus }: { limit: number; shouldMoveFocus: boolean }) {
  const headingId = useId()
  const sectionRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const reaction = buildDailyLimitReaction(limit)

  useEffect(() => {
    if (!shouldMoveFocus) return
    /**
     * 375px では案内が画面の下にはみ出すので、Pro の案内まで画面に入れる
     */
    sectionRef.current?.scrollIntoView({ block: "nearest" })
    headingRef.current?.focus({ preventScroll: true })
  }, [shouldMoveFocus])

  return (
    <section ref={sectionRef} aria-labelledby={headingId} className="px-6 py-6 text-center sm:px-8 sm:py-8">
      <LumiReaction isAnimated reaction={reaction} />
      <h2 ref={headingRef} className="mt-4 text-lg font-semibold text-fg outline-none" id={headingId} tabIndex={-1}>{reaction.heading}</h2>
      <p className="mt-2 text-sm leading-relaxed text-balance text-fg-muted">{reaction.message}</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <ButtonLink isBlock href="/progress/history" variant="primary">解いた問題を復習する</ButtonLink>
        <ButtonLink isBlock href="/vocabulary" variant="secondary">単語帳で復習する</ButtonLink>
      </div>
      <div className="mt-6 border-t border-line pt-5">
        <ProUpsellLink upsell={DAILY_LIMIT_UPSELL} />
      </div>
    </section>
  )
}
