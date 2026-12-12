import type { GetUserPlanResponse, PlanResponse } from "@repo/api-schema"

import { formatDateTimeInTimeZone } from "@/libs/format"

const PLAN_PAGE_PATH = "/settings/plan"

/**
 * プランの画面へのリンクを置いた場所。リンクの `?from=` に付け、開いたときの plan_page_viewed の from にする
 */
const PLAN_PAGE_ENTRY_POINTS = ["ad_slot", "avatar_menu", "daily_limit_wall"] as const

type PlanPageEntryPoint = (typeof PLAN_PAGE_ENTRY_POINTS)[number]

const PLAN_NAMES: Record<PlanResponse, string> = {
  free: "Free",
  pro: "Pro",
}

type Entitlements = GetUserPlanResponse["entitlements"]

/**
 * 比較の表の行。Free で api が止めている上限と、広告の有無だけを並べる。止めていない上限を並べると、Free でも使える機能を使えないと伝えてしまうため
 */
const COMPARISON_ROWS: { formatCell: (entitlements: Entitlements) => string, label: string, note: string }[] = [
  {
    formatCell: ({ daily_new_passage_limit: limit }) => (limit === null ? "無制限" : `1 日 ${limit} 問まで`),
    label: "新しい問題",
    note: "解き直しと再開は数えません",
  },
  {
    formatCell: ({ vocabulary_card_limit: cardLimit, vocabulary_daily_review_limit: dailyReviewLimit }) => {
      const limitLabels = [
        cardLimit === null ? null : `カード ${cardLimit} 枚`,
        dailyReviewLimit === null ? null : `復習 1 日 ${dailyReviewLimit} 枚`,
      ].filter((limitLabel): limitLabel is string => limitLabel !== null)
      return limitLabels.length === 0 ? "無制限" : `${limitLabels.join("・")}まで`
    },
    label: "単語帳",
    note: "新しい単語が 1 日に出る数は、Free と Pro で同じです",
  },
  {
    formatCell: ({ should_show_ads: shouldShowAds }) => (shouldShowAds ? "あり" : "なし"),
    label: "広告",
    note: "解いている間・復習の間は出しません",
  },
]

export type PlanComparisonRow = {
  /**
   * api の plans の順
   */
  cells: { plan: PlanResponse, text: string }[]
  label: string
  note: string
}

/**
 * プランの画面のリンクの先を、リンクを置いた場所（from）を付けて返す
 */
export const buildPlanPageHref = (from: PlanPageEntryPoint): string => `${PLAN_PAGE_PATH}?from=${from}`

/**
 * プランの画面の `?from=` の値を、plan_page_viewed の from にする。決まった場所でない値・無いとき（URL を直に開いた）は direct
 */
export const resolvePlanPageEntryPoint = (from: string | string[] | undefined): PlanPageEntryPoint | "direct" =>
  /**
   * URL を書き換えて、決まっていない文字列を記録させないため、決まった場所の値だけを通す
   */
  PLAN_PAGE_ENTRY_POINTS.find(entryPoint => entryPoint === from) ?? "direct"

/**
 * プラン（free・pro）の、画面に出す名前（Free・Pro）を返す
 */
export const formatPlanName = (plan: PlanResponse): string => PLAN_NAMES[plan]

/**
 * 今のプランの期間の文を返す。期限つきの Pro は、終わる日時を利用者のタイムゾーン（timeZone）で出す
 */
export const describePlanPeriod = ({ ends_at: endsAt, plan }: Pick<GetUserPlanResponse, "ends_at" | "plan">, timeZone: string): string => {
  if (plan === "free") return "無料で使えます"
  if (endsAt === null) return "期限はありません"
  return `${formatDateTimeInTimeZone(endsAt, timeZone)} まで。過ぎると Free に戻ります`
}

/**
 * Free と Pro の比較の表の行を、api が返したすべてのプランのできること（plans）から作る
 */
export const buildPlanComparisonRows = (plans: GetUserPlanResponse["plans"]): PlanComparisonRow[] =>
  COMPARISON_ROWS.map(({ formatCell, label, note }) => ({
    cells: plans.map(({ entitlements, plan }) => ({ plan, text: formatCell(entitlements) })),
    label,
    note,
  }))
