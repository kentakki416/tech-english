"use client"

import Link from "next/link"
import { useEffect, useId, useRef } from "react"

import { PLAN_LIMIT_ERROR_CODES } from "@repo/api-schema"

import { LumiReaction } from "@/components/features/learning-reward/LumiReaction"
import { ButtonLink } from "@/components/ui/Button"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildDailyLimitReaction, DAILY_LIMIT_UPSELL_CTA, DAILY_LIMIT_UPSELL_SURFACE } from "@/features/plan/daily-limit-guidance"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { trackEvent } from "@/libs/event-tracker"
import { useViewImpression } from "@/libs/use-view-impression"

/**
 * Free の 1 日の上限（limit 問）に当たったときの案内。励ますルミと、明日また解けること、無料でできる復習（解いた問題・単語帳）、Pro の案内の順に出す。
 * shouldMoveFocus なら、出たときにフォーカスを見出しへ移す。Pro の案内の区画が半分以上・1 秒以上画面に入ったら upsell_impression を 1 回、Pro の案内を押したら upsell_click を送る
 */
export function DailyLimitGuidance({ limit, shouldMoveFocus }: { limit: number; shouldMoveFocus: boolean }) {
  const headingId = useId()
  const sectionRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const proUpsellRef = useRef<HTMLDivElement>(null)
  const reaction = buildDailyLimitReaction(limit)
  const upsellProperties = { feature: PLAN_LIMIT_ERROR_CODES.dailyNewPassages, surface: DAILY_LIMIT_UPSELL_SURFACE }

  useViewImpression(proUpsellRef, () => trackEvent({ name: "upsell_impression", properties: upsellProperties }))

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
      <div ref={proUpsellRef} className="mt-6 border-t border-line pt-5">
        <p className="text-sm text-fg-muted">Pro なら 1 日に何問でも解けます</p>
        <Link
          className={`mt-2 inline-flex rounded-sm text-sm font-semibold text-primary underline-offset-2 hover:underline ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
          href={buildPlanPageHref(DAILY_LIMIT_UPSELL_SURFACE)}
          onClick={() => trackEvent({ name: "upsell_click", properties: { ...upsellProperties, cta: DAILY_LIMIT_UPSELL_CTA } })}
        >
          Pro プランを見る
        </Link>
      </div>
    </section>
  )
}
