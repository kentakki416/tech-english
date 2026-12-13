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

type HouseAd = {
  creative: NativeAdCreative
  /**
   * 出すのに要る、今日始めた新しい問題の数。無ければ数を問わない
   */
  minDailyNewPassagesUsed?: number
  /**
   * 出すのに要る、解いた問題の数（重複なし）。無ければ数を問わない
   */
  minSolvedPassageCount?: number
  /**
   * 出してよい位置。同じ位置に出せるカードが 2 つ以上あれば、この一覧の順に選ぶ
   */
  placements: readonly AdPlacement[]
}

/**
 * 自社の枠のカード。Pro の案内は、いま api が Free で止めている上限と鍵だけを伝える
 */
const HOUSE_ADS: readonly HouseAd[] = [
  {
    creative: {
      id: "pro_detailed_analytics",
      body: "苦手な技術の分野、読む速さの推移、間違えたままの設問を、進捗の画面で確かめられます。",
      cta: "Pro プランを見る",
      href: buildPlanPageHref(AD_SLOT_UPSELL_SURFACE),
      label: "notice",
      sourceId: "house",
      title: "技術タグ別の正答率を Pro で見る",
      upsell: { cta: "plan_page", feature: "can_see_detailed_analytics" },
    },
    /**
     * 解いた数が少ないうちは分析に出る数も少なく、見たいと思えないため
     */
    minSolvedPassageCount: 10,
    placements: ["home_aside"],
  },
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
    /**
     * 今日まだ新しい問題を始めていない人は上限を感じていないので、「何問でも」の案内を出さない
     */
    minDailyNewPassagesUsed: 1,
    placements: ["home_aside", "list_inline", "result_footer"],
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
 * 位置（placement）に出せる自社の枠のカードのうち、今日閉じておらず、今日見えた回数（viewCounts）が上限に達していない最初のカードを返す。無ければ null。
 * 今日始めた新しい問題の数を求めるカードは、その数（dailyNewPassagesUsed）に届いたときだけ選ぶ。
 * 解いた問題の数を求めるカードは、その数（solvedPassageCount）に届いたときだけ選び、数が無ければ選ばない
 */
export const pickHouseAdCreative = ({
  dailyNewPassagesUsed,
  dismissedIds,
  placement,
  solvedPassageCount,
  viewCounts,
}: {
  dailyNewPassagesUsed: number
  dismissedIds: readonly string[]
  placement: AdPlacement
  solvedPassageCount?: number
  viewCounts: Readonly<Record<string, number>>
}): NativeAdCreative | null =>
  HOUSE_ADS.find(({ creative, minDailyNewPassagesUsed, minSolvedPassageCount, placements }) =>
    placements.includes(placement)
    && !dismissedIds.includes(creative.id)
    && (viewCounts[creative.id] ?? 0) < HOUSE_AD_DAILY_VIEW_LIMIT
    && dailyNewPassagesUsed >= (minDailyNewPassagesUsed ?? 0)
    && (minSolvedPassageCount === undefined || (solvedPassageCount !== undefined && solvedPassageCount >= minSolvedPassageCount)),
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
 * `ID:回数` を `.` でつないだ値から、ID と回数の組を取り出す。ID の形は問わず、回数の読めない項目は捨てる
 */
const parseIdCountPairs = (value: string): [string, number][] =>
  value.split(".").flatMap((entry): [string, number][] => {
    const [, id, count] = /^([^:]+):(\d+)$/.exec(entry) ?? []
    return id === undefined ? [] : [[id, Number(count)]]
  })

/**
 * 見えた回数の cookie の値から、カードの ID ごとの今日見えた回数を取り出す。cookie が無ければ空で、知らない ID と読めない回数は捨てる
 */
export const parseHouseAdViewCounts = (value: string | undefined): Record<string, number> =>
  Object.fromEntries(parseIdCountPairs(value ?? "").filter(([id]) => HOUSE_AD_IDS.has(id)))

/**
 * カードの ID ごとの今日見えた回数（viewCounts）を持つ cookie の、`document.cookie` に入れる文字列を作る。now の次の 0 時（端末の時刻）に消える
 */
export const buildHouseAdViewCookie = (viewCounts: Readonly<Record<string, number>>, now: Date): string =>
  buildCookieExpiringAtNextMidnight(HOUSE_AD_VIEW_COOKIE, Object.entries(viewCounts).map(([id, count]) => `${id}:${count}`).join("."), now)

export const forTesting = { parseIdCountPairs }
