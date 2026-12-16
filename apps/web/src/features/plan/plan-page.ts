import type { GetUserPlanResponse, PlanResponse } from "@repo/api-schema"

import { formatDateTimeInTimeZone } from "@/libs/format"

const PLAN_PAGE_PATH = "/settings/plan"

/**
 * プランの画面へのリンクを置いた場所。リンクの `?from=` に付け、開いたときの plan_page_viewed の from にする
 */
const PLAN_PAGE_ENTRY_POINTS = ["ad_slot", "analytics_teaser", "avatar_menu", "daily_limit_wall", "locked_chapter", "playback_rate", "settings"] as const

export type PlanPageEntryPoint = (typeof PLAN_PAGE_ENTRY_POINTS)[number]

const PLAN_NAMES: Record<PlanResponse, string> = {
  free: "Free",
  pro: "Pro",
}

type Entitlements = GetUserPlanResponse["entitlements"]

/**
 * 読み上げの、Pro だけの使い方（できることの項目）と、比較の表での名前
 */
const READ_ALOUD_EXTRAS: { key: keyof Pick<Entitlements, "can_change_playback_rate" | "can_follow_highlight" | "can_play_by_paragraph">, label: string }[] = [
  { key: "can_change_playback_rate", label: "速さの変更" },
  { key: "can_play_by_paragraph", label: "段落ごと" },
  { key: "can_follow_highlight", label: "単語の追従" },
]

/**
 * 読み上げの比較の表の欄の文を作る。使えるものを並べ、どれも使えなければ等速の全文だけ
 */
const formatReadAloudCell = (entitlements: Entitlements): string => {
  const labels = READ_ALOUD_EXTRAS.filter(({ key }) => entitlements[key]).map(({ label }) => label)
  return labels.length === 0 ? "等速で全文" : labels.join("・")
}

/**
 * 比較の表の行。Free で止めている上限と鍵、広告の有無だけを並べる。止めていない上限を並べると、Free でも使える機能を使えないと伝えてしまうため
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
    /**
     * 解ける章の名前を並べず「印」で言うのは、Free で解ける章は教材の章ごとの設定で決まり、表で約束しないため
     */
    formatCell: ({ can_practice_all_grammar_chapters: canPracticeAll }) => (canPracticeAll ? "すべての章" : "Pro の印が無い章"),
    label: "文法の問題",
    note: "確認問題と章末テスト。解説はどの章も読めます",
  },
  {
    formatCell: formatReadAloudCell,
    label: "読み上げ",
    note: "全文の再生はどちらも使えます",
  },
  {
    formatCell: ({ can_see_detailed_analytics: canSeeDetailedAnalytics }) => (canSeeDetailedAnalytics ? "タグ別・読む速さ・間違えた設問" : "設問の種類別まで"),
    label: "詳しい分析",
    note: "進捗の画面。設問の種類別の正答率はどちらも見られます",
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
 * 今のプランの期間の文を返す。期限つきの Pro は、終わる日時を利用者のタイムゾーン（timeZone）で出す。
 * 全員 Pro の期間だけで Pro（is_promo_pro）なら、公開記念の期間で全員が使えることと、料金も手続きも要らずに Free に戻ることを出す
 */
export const describePlanPeriod = (
  { ends_at: endsAt, is_promo_pro: isPromoPro, plan }: Pick<GetUserPlanResponse, "ends_at" | "is_promo_pro" | "plan">,
  timeZone: string,
): string => {
  if (plan === "free") return "無料で使えます"
  if (endsAt === null) return "期限はありません"
  const endsAtText = formatDateTimeInTimeZone(endsAt, timeZone)
  if (isPromoPro) return `公開記念の期間中は、全員が Pro を使えます（${endsAtText} まで）。過ぎると自動で Free に戻ります。料金はかからず、手続きも要りません`
  return `${endsAtText} まで。過ぎると Free に戻ります`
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
