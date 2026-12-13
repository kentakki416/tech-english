"use client"

import Link from "next/link"
import { useRef } from "react"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { DETAILED_ANALYTICS_UPSELL, PRO_UPSELL_CTA } from "@/features/plan/pro-upsell"
import { trackEvent } from "@/libs/event-tracker"
import { useViewImpression } from "@/libs/use-view-impression"

/**
 * 詳しい分析を見られない人に、見本（children）をぼかして操作できなくし、その上に Pro の案内を重ねる。
 * 案内のカードが半分以上・1 秒以上画面に入ったら upsell_impression を 1 回、「Pro プランを見る」を押したら upsell_click を送る
 */
export function DetailedAnalyticsTeaser({ children }: { children: React.ReactNode }) {
  const upsellRef = useRef<HTMLDivElement>(null)
  const properties = { feature: DETAILED_ANALYTICS_UPSELL.feature, surface: DETAILED_ANALYTICS_UPSELL.surface }

  useViewImpression(upsellRef, () => trackEvent({ name: "upsell_impression", properties }))

  return (
    <div className="relative">
      {/**
        * 見本は本人の記録ではないので、読み上げにも Tab にも出さない
        */}
      <div aria-hidden inert className="pointer-events-none blur-sm select-none">
        {children}
      </div>
      <div className="absolute inset-x-0 top-0 flex justify-center pt-6 sm:pt-12">
        <div ref={upsellRef} className="w-full max-w-sm rounded-card border border-line bg-surface px-5 py-5 text-center shadow-lg">
          <p className="text-base font-semibold text-fg">Pro で見られます</p>
          <p className="mt-2 text-sm text-pretty text-fg-muted">{DETAILED_ANALYTICS_UPSELL.text}</p>
          <Link
            className={`mt-2 inline-flex items-center rounded-sm text-sm font-semibold text-primary underline-offset-2 hover:underline ${FOCUS_RING_CLASS} ${TAP_TARGET_CLASS}`}
            href={buildPlanPageHref(DETAILED_ANALYTICS_UPSELL.surface)}
            onClick={() => trackEvent({ name: "upsell_click", properties: { ...properties, cta: PRO_UPSELL_CTA } })}
          >
            Pro プランを見る
          </Link>
        </div>
      </div>
    </div>
  )
}
