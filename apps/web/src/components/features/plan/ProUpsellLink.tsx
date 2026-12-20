"use client"

import Link from "next/link"
import { useRef } from "react"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { PRO_UPSELL_CTA, type ProUpsell } from "@/features/plan/pro-upsell"
import { trackEvent } from "@/libs/event-tracker"
import { useViewImpression } from "@/libs/use-view-impression"

/**
 * Pro でできること（upsell.text）の 1 行と「Pro プランを見る」のリンクを出し、その間に children を添える。半分以上が 1 秒以上画面に入ったら upsell_impression を 1 回、リンクを押したら upsell_click を送る
 */
export function ProUpsellLink({ children, upsell }: { children?: React.ReactNode, upsell: ProUpsell }) {
  const upsellRef = useRef<HTMLDivElement>(null)
  const properties = { feature: upsell.feature, surface: upsell.surface }

  useViewImpression(upsellRef, () => trackEvent({ name: "upsell_impression", properties }))

  return (
    <div ref={upsellRef}>
      <p className="text-sm text-pretty text-fg-muted [word-break:auto-phrase]">{upsell.text}</p>
      {children}
      <Link
        className={`mt-2 inline-flex rounded-sm text-sm font-semibold text-primary underline-offset-2 hover:underline ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
        href={buildPlanPageHref(upsell.surface)}
        onClick={() => trackEvent({ name: "upsell_click", properties: { ...properties, cta: PRO_UPSELL_CTA } })}
      >
        Pro プランを見る
      </Link>
    </div>
  )
}
