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

type HouseAd = {
  creative: NativeAdCreative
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

/**
 * 位置（placement）に出せる自社の枠のカードのうち、今日閉じていない最初のカードを返す。無ければ null。
 * 解いた問題の数を求めるカードは、その数（solvedPassageCount）に届いたときだけ選び、数が無ければ選ばない
 */
export const pickHouseAdCreative = ({
  dismissedIds,
  placement,
  solvedPassageCount,
}: {
  dismissedIds: readonly string[]
  placement: AdPlacement
  solvedPassageCount?: number
}): NativeAdCreative | null =>
  HOUSE_ADS.find(({ creative, minSolvedPassageCount, placements }) =>
    placements.includes(placement)
    && !dismissedIds.includes(creative.id)
    && (minSolvedPassageCount === undefined || (solvedPassageCount !== undefined && solvedPassageCount >= minSolvedPassageCount)))?.creative ?? null

/**
 * 閉じた自社の枠の cookie の値から、カードの ID を取り出す。cookie が無ければ空で、知らない ID は捨てる
 */
export const parseDismissedHouseAdIds = (value: string | undefined): string[] => {
  if (value === undefined) return []
  const knownIds = new Set(HOUSE_ADS.map(({ creative }) => creative.id))
  return [...new Set(value.split(".").filter(id => knownIds.has(id)))]
}

/**
 * 閉じた自社の枠のカードの ID（dismissedIds）を持つ cookie の、`document.cookie` に入れる文字列を作る。
 * 閉じたカードはその日だけ出さないので、now の次の 0 時（端末の時刻）に消えるようにする
 */
export const buildDismissedHouseAdCookie = (dismissedIds: readonly string[], now: Date): string => {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return `${DISMISSED_HOUSE_AD_COOKIE}=${[...new Set(dismissedIds)].join(".")}; path=/; expires=${nextMidnight.toUTCString()}; samesite=lax`
}
