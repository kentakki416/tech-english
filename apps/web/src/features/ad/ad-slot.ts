import { pickHouseAdCreative } from "./house-ad"

/**
 * 広告の枠を置く位置
 */
export type AdPlacement = "grammar_chapter_end" | "home_aside" | "list_inline" | "result_footer"

/**
 * 枠を埋める配信元。いまは自社の枠（house）だけ
 */
export type AdSourceId = "house"

/**
 * 自前のカードで描く広告・お知らせ 1 枚。label は枠に出す印（ad は「広告」、notice は「tech-english からのお知らせ」）。
 * Pro の案内のカードは、upsell に upsell_impression・upsell_click の feature と cta を持つ（ほかのカードは null）
 */
export type NativeAdCreative = {
  id: string
  body: string
  cta: string
  href: string
  label: "ad" | "notice"
  sourceId: AdSourceId
  title: string
  upsell: { cta: string, feature: string } | null
}

/**
 * 枠を埋める配信元を選ぶのに使う、利用者の端末と学習の状態
 */
type AdContext = {
  /**
   * 今日始めた新しい問題の数（`GET /api/user/plan` の usage.daily_new_passages.used）
   */
  dailyNewPassagesUsed: number
  /**
   * 今日閉じた自社の枠のカードの ID
   */
  dismissedHouseAdIds: readonly string[]
  /**
   * 自社の枠のカードの ID ごとの、今日見えた回数
   */
  houseAdViewCounts: Readonly<Record<string, number>>
  placement: AdPlacement
  /**
   * 利用者の解いた問題の数（重複なし）。無ければ、解いた問題の数を求めるカードを選ばない
   */
  solvedPassageCount?: number
}

/**
 * 位置ごとに、埋めるのを試す配信元の順。外部の配信元を足すときは、ここで自社の枠の前に並べる
 */
const AD_SOURCE_ORDER: Record<AdPlacement, readonly AdSourceId[]> = {
  grammar_chapter_end: ["house"],
  home_aside: ["house"],
  list_inline: ["house"],
  result_footer: ["house"],
}

const NATIVE_AD_PICKERS: Record<AdSourceId, (context: AdContext) => NativeAdCreative | null> = {
  house: ({ dailyNewPassagesUsed, dismissedHouseAdIds, houseAdViewCounts, placement, solvedPassageCount }) =>
    pickHouseAdCreative({ dailyNewPassagesUsed, dismissedIds: dismissedHouseAdIds, placement, solvedPassageCount, viewCounts: houseAdViewCounts }),
}

export type AdSlotFill =
  | { creative: NativeAdCreative, kind: "filled" }
  | { kind: "unfilled", tried: AdSourceId[] }

/**
 * 位置の配信元の順に試し、最初に埋められた配信元のカードを返す。どれも埋められなければ自社の枠で埋め、それも出すものが無ければ、試した配信元を返す
 */
export const resolveAdSlotFill = (context: AdContext): AdSlotFill => {
  const order = AD_SOURCE_ORDER[context.placement]
  const sourceIds: AdSourceId[] = order.includes("house") ? [...order] : [...order, "house"]
  for (const sourceId of sourceIds) {
    const creative = NATIVE_AD_PICKERS[sourceId](context)
    if (creative) return { creative, kind: "filled" }
  }
  return { kind: "unfilled", tried: sourceIds }
}

const LIST_INLINE_AD_AFTER_ROW_COUNT = 5

/**
 * 読解の一覧の rowIndex 番目（0 から）の行の後に、広告の枠を置くかを判定する。LIST_INLINE_AD_AFTER_ROW_COUNT 行目の後で、その後ろにも行があるときだけ置く
 */
export const shouldPlaceListInlineAdAfterRow = ({ rowCount, rowIndex }: { rowCount: number, rowIndex: number }): boolean => {
  // 一覧の最後には置かない。枠を描かないとき（Pro）に、最後の行の下に区切りの線が残るため
  const hasRowAfter = rowIndex < rowCount - 1
  return rowIndex === LIST_INLINE_AD_AFTER_ROW_COUNT - 1 && hasRowAfter
}
