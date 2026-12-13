import "server-only"

import { cookies } from "next/headers"

import { TrackEvent } from "@/components/ui/TrackEvent"
import { type AdPlacement, resolveAdSlotFill } from "@/features/ad/ad-slot"
import { DISMISSED_HOUSE_AD_COOKIE, HOUSE_AD_VIEW_COOKIE, parseDismissedHouseAdIds, parseHouseAdViewCounts } from "@/features/ad/house-ad"
import { getUserPlan } from "@/features/plan/get-user-plan"
import { ignoreUnlessNavigation } from "@/libs/session"

import { NativeAdCard } from "./NativeAdCard"

/**
 * 広告の枠。api が広告を出すと返した利用者（Free）にだけ、位置（placement）の配信元の順で埋めたカードを出す。解いた問題の数（solvedPassageCount）を渡すと、その数を求めるカードも選べる。
 * 広告を出さない利用者（Pro）と、プランを読めなかったときは何も描かない。どの配信元も埋められなければ何も描かず、ad_unfilled を送る
 */
export async function AdSlot({ placement, solvedPassageCount }: { placement: AdPlacement, solvedPassageCount?: number }) {
  const [userPlan, cookieStore] = await Promise.all([getUserPlan().catch(ignoreUnlessNavigation), cookies()])
  if (userPlan === null || !userPlan.entitlements.should_show_ads) return null

  /**
   * 閉じたカードと今日見せた回数が上限のカードを server で外し、描いた後に枠が消えたり差し替わったりしないようにする
   */
  const fill = resolveAdSlotFill({
    dailyNewPassagesUsed: userPlan.usage.daily_new_passages.used,
    dismissedHouseAdIds: parseDismissedHouseAdIds(cookieStore.get(DISMISSED_HOUSE_AD_COOKIE)?.value),
    houseAdViewCounts: parseHouseAdViewCounts(cookieStore.get(HOUSE_AD_VIEW_COOKIE)?.value),
    placement,
    solvedPassageCount,
  })
  if (fill.kind === "unfilled") return <TrackEvent name="ad_unfilled" properties={{ placement, tried: fill.tried.join(",") }} />
  return <NativeAdCard creative={fill.creative} placement={placement} />
}
