"use client"

import { ButtonLink } from "@/components/ui/Button"
import { buildPlanPageHref } from "@/features/plan/plan-page"
import { PRO_UPSELL_CTA, type ProUpsell } from "@/features/plan/pro-upsell"
import { trackEvent } from "@/libs/event-tracker"

/**
 * ボタンの見た目の「Pro プランを見る」。押したときに upsell_click を送る。出したときの upsell_impression は送らない
 */
export function ProPlanButtonLink({ className, upsell }: { className?: string, upsell: ProUpsell }) {
  return (
    <ButtonLink
      className={className}
      href={buildPlanPageHref(upsell.surface)}
      variant="secondary"
      onClick={() => trackEvent({ name: "upsell_click", properties: { cta: PRO_UPSELL_CTA, feature: upsell.feature, surface: upsell.surface } })}
    >
      Pro プランを見る
    </ButtonLink>
  )
}
