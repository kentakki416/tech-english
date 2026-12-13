"use client"

import { usePathname } from "next/navigation"
import { useId, useRef, useState } from "react"

import { ButtonLink } from "@/components/ui/Button"
import { IconButton } from "@/components/ui/IconButton"
import type { AdPlacement, NativeAdCreative } from "@/features/ad/ad-slot"
import {
  AD_SLOT_UPSELL_SURFACE,
  buildDismissedHouseAdCookie,
  buildHouseAdViewCookie,
  DISMISSED_HOUSE_AD_COOKIE,
  HOUSE_AD_VIEW_COOKIE,
  parseDismissedHouseAdIds,
  parseHouseAdViewCounts,
} from "@/features/ad/house-ad"
import { defineClassNames } from "@/libs/class-names"
import { findCookieValue } from "@/libs/cookie"
import { trackEvent } from "@/libs/event-tracker"
import { useViewImpression } from "@/libs/use-view-impression"

const LABEL_TEXTS: Record<NativeAdCreative["label"], string> = {
  ad: "広告",
  notice: "tech-english からのお知らせ",
}

/**
 * 位置ごとの枠の形と、先に取っておく高さ。外部の広告に替えても同じ高さで受け、読み込みで下の要素をずらさない。
 * 読解の一覧の枠は、一覧の行と同じ形（1024px 未満はカード、1024px 以上は線で区切った行）にする
 */
const FRAME_CLASS: Record<AdPlacement, string> = defineClassNames({
  grammar_chapter_end: "min-h-44 rounded-card border border-line bg-surface p-4 shadow-card",
  home_aside: "min-h-44 rounded-card border border-line bg-surface p-4 shadow-card",
  list_inline: "min-h-44 rounded-card border border-line bg-surface p-4 shadow-card lg:min-h-25 lg:rounded-none lg:border-0 lg:px-5 lg:py-3.5 lg:shadow-none",
  result_footer: "min-h-44 rounded-card border border-line bg-canvas p-4",
})

const CONTENT_CLASS: Record<AdPlacement, string> = defineClassNames({
  grammar_chapter_end: "flex-col items-start",
  home_aside: "flex-col items-start",
  list_inline: "flex-col items-start lg:flex-row lg:items-center lg:justify-between lg:gap-6",
  result_footer: "flex-col items-start",
})

/**
 * 自前のカードで描く広告・お知らせ 1 枚。左上に「広告」か「tech-english からのお知らせ」の印を出し、副ボタンの見た目のリンクで先へ送る。
 * 半分以上が 1 秒以上画面に入ったら ad_impression、リンクを押したら ad_click を送り、Pro の案内のカードなら upsell_impression・upsell_click も送る。
 * 自社の枠は、見えたらそのカードの今日見えた回数を cookie に足し、「×」で閉じたら閉じたカードを cookie に覚える
 */
export function NativeAdCard({ creative, placement }: { creative: NativeAdCreative, placement: AdPlacement }) {
  const labelId = useId()
  const frameRef = useRef<HTMLElement>(null)
  const page = usePathname()
  const [isDismissed, setIsDismissed] = useState(false)
  const eventProperties = { creative_id: creative.id, page, placement, source_id: creative.sourceId }
  const upsellProperties = creative.upsell && { feature: creative.upsell.feature, surface: AD_SLOT_UPSELL_SURFACE }

  /**
   * このカードが今日見えた回数を 1 つ増やし、cookie に覚える
   */
  const countHouseAdView = () => {
    const viewCounts = parseHouseAdViewCounts(findCookieValue(document.cookie, HOUSE_AD_VIEW_COOKIE))
    document.cookie = buildHouseAdViewCookie({ ...viewCounts, [creative.id]: (viewCounts[creative.id] ?? 0) + 1 }, new Date())
  }

  useViewImpression(frameRef, () => {
    /**
     * 閉じた枠は画面から外れても見張りの知らせが来ないことがあるので、見えた 1 秒の間に閉じたら送らない
     */
    if (isDismissed) return
    if (creative.sourceId === "house") countHouseAdView()
    trackEvent({ name: "ad_impression", properties: eventProperties })
    if (upsellProperties) trackEvent({ name: "upsell_impression", properties: upsellProperties })
  })

  /**
   * リンクを押したことを送る。Pro の案内のカードなら、Pro の案内を押したことも送る
   */
  const trackClick = () => {
    trackEvent({ name: "ad_click", properties: eventProperties })
    if (creative.upsell && upsellProperties) trackEvent({ name: "upsell_click", properties: { ...upsellProperties, cta: creative.upsell.cta } })
  }

  /**
   * カードを閉じ、今日はこのカードを出さないよう cookie に覚える
   */
  const dismiss = () => {
    /**
     * 描いた時点の値でなく今の cookie に足す。別のタブで閉じたカードを上書きして消さないため
     */
    const dismissedIds = parseDismissedHouseAdIds(findCookieValue(document.cookie, DISMISSED_HOUSE_AD_COOKIE))
    document.cookie = buildDismissedHouseAdCookie([...dismissedIds, creative.id], new Date())
    trackEvent({ name: "ad_dismissed", properties: eventProperties })
    setIsDismissed(true)
  }

  if (isDismissed) return null

  return (
    <aside ref={frameRef} aria-labelledby={labelId} className={`flex flex-col ${FRAME_CLASS[placement]}`}>
      <div className="flex min-h-5 items-center justify-between gap-3">
        <p className="text-[11px] tracking-[0.04em] text-fg-faint" id={labelId}>{LABEL_TEXTS[creative.label]}</p>
        {creative.sourceId === "house" && (
          <IconButton className="-my-1.5 -mr-1.5" label="このお知らせを閉じる" size="sm" onClick={dismiss}>
            <svg aria-hidden className="size-3.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" viewBox="0 0 16 16">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </IconButton>
        )}
      </div>
      <div className={`mt-1.5 flex gap-3 ${CONTENT_CLASS[placement]}`}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-fg">{creative.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-fg-muted">{creative.body}</p>
        </div>
        <ButtonLink
          className="shrink-0"
          href={creative.href}
          size="sm"
          variant="secondary"
          onClick={trackClick}
        >
          {creative.cta}
        </ButtonLink>
      </div>
    </aside>
  )
}
