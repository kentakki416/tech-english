import { PLAN_LIMIT_ERROR_CODES } from "@repo/api-schema"

import { buildPlanPageHref } from "@/features/plan/plan-page"

import type { AdPlacement, NativeAdCreative } from "./ad-slot"

/**
 * Pro の案内を広告の枠に出したときの、upsell_impression・upsell_click の surface
 */
export const AD_SLOT_UPSELL_SURFACE = "ad_slot"

/**
 * 閉じた自社の枠のカードの ID を、`.` でつないで持つ cookie。閉じた日の終わり（端末の時刻の 0 時）に消える
 */
export const DISMISSED_HOUSE_AD_COOKIE = "dismissed_house_ads"

/**
 * 自社の枠のカードが今日見えた回数を、`ID:回数` を `.` でつないで持つ cookie。見えた日の終わり（端末の時刻の 0 時）に消える
 */
export const HOUSE_AD_VIEW_COOKIE = "house_ad_views"

/**
 * 同じカードを 1 日に見せる回数の上限（端末ごと）
 */
const HOUSE_AD_DAILY_VIEW_LIMIT = 3

/**
 * 自社の枠のカードを出すかを決めるのに使う、利用者の今日の状態
 */
export type HouseAdAudience = {
  /**
   * 今日始めた新しい問題の数（`GET /api/user/plan` の usage.daily_new_passages.used）
   */
  dailyNewPassagesUsed: number
}

type HouseAd = {
  creative: NativeAdCreative
  /**
   * 出してよい位置。同じ位置に出せるカードが 2 つ以上あれば、この一覧の順に選ぶ
   */
  placements: readonly AdPlacement[]
  /**
   * 位置のほかに出す条件。無ければ位置だけで出す
   */
  shouldShow?: (audience: HouseAdAudience) => boolean
}

/**
 * 自社の枠のカード。Pro の案内は、いま api が Free で止めている上限だけを伝える
 */
const HOUSE_ADS: readonly HouseAd[] = [
  {
    creative: {
      id: "pro_unlimited_passages",
      body: "新しい問題の 1 日の上限がなくなります。解き直しは Free でも何度でもできます。",
      cta: "Pro プランを見る",
      href: buildPlanPageHref(AD_SLOT_UPSELL_SURFACE),
      label: "notice",
      sourceId: "house",
      title: "Pro なら 1 日に何問でも解けます",
      upsell: { cta: "plan_page", feature: PLAN_LIMIT_ERROR_CODES.dailyNewPassages },
    },
    placements: ["home_aside", "list_inline", "result_footer"],
    /**
     * 今日まだ新しい問題を始めていない人は上限を感じていないので、「何問でも」の案内を出さない
     */
    shouldShow: ({ dailyNewPassagesUsed }) => dailyNewPassagesUsed >= 1,
  },
  {
    creative: {
      id: "pro_unlimited_vocabulary",
      body: "単語帳のカードの枚数と、1 日に復習できる枚数の上限がなくなります。",
      cta: "Pro プランを見る",
      href: buildPlanPageHref(AD_SLOT_UPSELL_SURFACE),
      label: "notice",
      sourceId: "house",
      title: "Pro なら単語帳のカードを何枚でも",
      upsell: { cta: "plan_page", feature: PLAN_LIMIT_ERROR_CODES.vocabularyCards },
    },
    placements: ["grammar_chapter_end", "home_aside", "result_footer"],
  },
]

const HOUSE_AD_IDS: ReadonlySet<string> = new Set(HOUSE_ADS.map(({ creative }) => creative.id))

/**
 * 位置（placement）に出せる自社の枠のカードのうち、出す条件に合い、今日閉じておらず、今日見えた回数が上限に達していない最初のカードを返す。無ければ null
 */
export const pickHouseAdCreative = ({ dailyNewPassagesUsed, dismissedIds, placement, viewCounts }: HouseAdAudience & {
  dismissedIds: readonly string[]
  placement: AdPlacement
  viewCounts: Readonly<Record<string, number>>
}): NativeAdCreative | null =>
  HOUSE_ADS.find(({ creative, placements, shouldShow }) =>
    placements.includes(placement)
    && !dismissedIds.includes(creative.id)
    && (viewCounts[creative.id] ?? 0) < HOUSE_AD_DAILY_VIEW_LIMIT
    && (shouldShow?.({ dailyNewPassagesUsed }) ?? true),
  )?.creative ?? null

/**
 * 閉じた自社の枠の cookie の値から、カードの ID を取り出す。cookie が無ければ空で、知らない ID は捨てる
 */
export const parseDismissedHouseAdIds = (value: string | undefined): string[] => {
  if (value === undefined) return []
  return [...new Set(value.split(".").filter(id => HOUSE_AD_IDS.has(id)))]
}

/**
 * name=value の cookie を、now の次の 0 時（端末の時刻）に消える `document.cookie` の文字列にする
 */
const buildCookieExpiringAtNextMidnight = (name: string, value: string, now: Date): string => {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return `${name}=${value}; path=/; expires=${nextMidnight.toUTCString()}; samesite=lax`
}

/**
 * 閉じた自社の枠のカードの ID（dismissedIds）を持つ cookie の、`document.cookie` に入れる文字列を作る。
 * 閉じたカードはその日だけ出さないので、now の次の 0 時（端末の時刻）に消えるようにする
 */
export const buildDismissedHouseAdCookie = (dismissedIds: readonly string[], now: Date): string =>
  buildCookieExpiringAtNextMidnight(DISMISSED_HOUSE_AD_COOKIE, [...new Set(dismissedIds)].join("."), now)

/**
 * 見えた回数の cookie の値から、カードの ID ごとの今日見えた回数を取り出す。cookie が無ければ空で、知らない ID と読めない回数は捨てる
 */
export const parseHouseAdViewCounts = (value: string | undefined): Record<string, number> => {
  const viewCounts: Record<string, number> = {}
  for (const entry of value?.split(".") ?? []) {
    const [, id, count] = /^(\w+):(\d+)$/.exec(entry) ?? []
    if (id !== undefined && HOUSE_AD_IDS.has(id)) viewCounts[id] = Number(count)
  }
  return viewCounts
}

/**
 * カードの ID ごとの今日見えた回数（viewCounts）を持つ cookie の、`document.cookie` に入れる文字列を作る。now の次の 0 時（端末の時刻）に消える
 */
export const buildHouseAdViewCookie = (viewCounts: Readonly<Record<string, number>>, now: Date): string =>
  buildCookieExpiringAtNextMidnight(HOUSE_AD_VIEW_COOKIE, Object.entries(viewCounts).map(([id, count]) => `${id}:${count}`).join("."), now)
