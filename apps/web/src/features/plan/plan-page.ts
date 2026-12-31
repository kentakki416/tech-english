import { BILLING_PRICES_YEN, type GetUserPlanResponse, type PlanResponse } from "@repo/api-schema"

import { BILLING_PORTAL_BUTTON_LABEL } from "@/features/billing/billing-portal"
import { BILLING_INTERVAL_NAMES } from "@/features/billing/checkout"
import { formatDateTimeInTimeZone, formatYen } from "@/libs/format"

const PLAN_PAGE_PATH = "/settings/plan"

/**
 * プランの画面へのリンクを置いた場所。リンクの `?from=` に付け、開いたときの plan_page_viewed の from にする
 */
const PLAN_PAGE_ENTRY_POINTS = ["ad_slot", "analytics_teaser", "avatar_menu", "daily_limit_wall", "locked_chapter", "playback_rate", "promo_ending_notice", "settings", "trial_ending_notice", "vocabulary_limit"] as const

export type PlanPageEntryPoint = (typeof PLAN_PAGE_ENTRY_POINTS)[number]

const PLAN_NAMES: Record<PlanResponse, string> = {
  free: "Free",
  pro: "Pro",
}

type Entitlements = GetUserPlanResponse["entitlements"]

type Subscription = NonNullable<GetUserPlanResponse["subscription"]>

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
    formatCell: ({ daily_new_passage_limit: limit }) => (limit === null ? "無制限" : `1\u00a0日 ${limit}\u00a0問まで`),
    label: "新しい問題",
    note: "解き直しと再開は数えません",
  },
  {
    formatCell: ({ vocabulary_card_limit: cardLimit, vocabulary_daily_review_limit: dailyReviewLimit }) => {
      const limitLabels = [
        cardLimit === null ? null : `カード ${cardLimit}\u00a0枚`,
        dailyReviewLimit === null ? null : `復習\u00a01\u00a0日 ${dailyReviewLimit}\u00a0枚`,
      ].filter((limitLabel): limitLabel is string => limitLabel !== null)
      return limitLabels.length === 0 ? "無制限" : `${limitLabels.join("・")}まで`
    },
    label: "単語帳",
    note: "定着した単語は数えません。新しい単語が 1\u00a0日に出る数は、Free と Pro で同じです",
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
  // URL を書き換えて、決まっていない文字列を記録させないため、決まった場所の値だけを通す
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
 * 決済の購読（subscription）の状態の文を返す。体験中・支払い中・支払いの失敗のときだけ文を作り、ほかの状態は null。
 * 日時は利用者のタイムゾーン（timeZone）で出す
 */
const describeSubscription = (subscription: Subscription, timeZone: string): string | null => {
  const intervalName = BILLING_INTERVAL_NAMES[subscription.interval]
  const periodEndsAt = formatDateTimeInTimeZone(subscription.current_period_ends_at, timeZone)
  if (subscription.status === "trialing") {
    // 体験の途中の解約は、その時点で Free になる（Stripe の購読は体験の終わりまで trialing のまま）
    if (subscription.cancel_at_period_end) return "無料体験を解約しました。料金はかかりません"
    const trialEndsAt = formatDateTimeInTimeZone(subscription.trial_ends_at ?? subscription.current_period_ends_at, timeZone)
    return `${intervalName}・無料体験中。${trialEndsAt} に ${formatYen(BILLING_PRICES_YEN[subscription.interval])}（税込）を請求します`
  }
  if (subscription.status === "active") {
    return subscription.cancel_at_period_end
      ? `${intervalName}。解約を予約しています。${periodEndsAt} に Free に戻ります`
      : `${intervalName}。次の請求は ${periodEndsAt} です`
  }
  if (subscription.status === "past_due") return `${intervalName}。お支払いに失敗しました。「${BILLING_PORTAL_BUTTON_LABEL}」からカードを確かめてください`
  return null
}

/**
 * 今のプランの文を返す。決済の購読が体験中・支払い中・支払いの失敗なら購読の状態の文、ほかはプランの期間の文（describePlanPeriod）
 */
export const describeCurrentPlan = (
  userPlan: Pick<GetUserPlanResponse, "ends_at" | "is_promo_pro" | "plan" | "subscription">,
  timeZone: string,
): string => (userPlan.subscription === null ? null : describeSubscription(userPlan.subscription, timeZone)) ?? describePlanPeriod(userPlan, timeZone)

/**
 * 全員 Pro の期間の終わりの知らせの文を返す。api が知らせを出すとした（should_show_promo_ending_notice）ときだけ文を作り、
 * 終わる日時（ends_at）を利用者のタイムゾーン（timeZone）で出す。出さないときと、終わる日時が無いときは null
 */
export const describePromoEndingNotice = (
  { ends_at: endsAt, should_show_promo_ending_notice: shouldShow }: Pick<GetUserPlanResponse, "ends_at" | "should_show_promo_ending_notice">,
  timeZone: string,
): string | null => {
  if (!shouldShow || endsAt === null) return null
  return `公開記念で全員が Pro を使える期間は、${formatDateTimeInTimeZone(endsAt, timeZone)} までです。過ぎると自動で Free に戻ります`
}

/**
 * プランの画面に出す無料体験の終わりの知らせの文を返す。api が知らせを出すとした（should_show_trial_ending_notice）ときだけ、
 * 続けない場合の解約の手順の文を作り、出さないときは null
 */
export const describeTrialEndingNotice = (
  { should_show_trial_ending_notice: shouldShow }: Pick<GetUserPlanResponse, "should_show_trial_ending_notice">,
): string | null =>
  (shouldShow ? `無料体験はまもなく終わります。続けない場合は、それまでに下の「${BILLING_PORTAL_BUTTON_LABEL}」から解約してください。無料体験中に解約すれば、料金はかかりません` : null)

/**
 * ホームの下に出す無料体験の終わりの知らせの文を返す。api が知らせを出すとした（should_show_trial_ending_notice）ときだけ、
 * 体験の終わる日時（利用者のタイムゾーン timeZone）と、請求する支払いの期間の単位と金額を入れて作る。出さないときと、購読か体験の終わりが無いときは null
 */
export const describeTrialEndingHomeNotice = (
  { should_show_trial_ending_notice: shouldShow, subscription }: Pick<GetUserPlanResponse, "should_show_trial_ending_notice" | "subscription">,
  timeZone: string,
): string | null => {
  if (!shouldShow || subscription === null || subscription.trial_ends_at === null) return null
  const trialEndsAt = formatDateTimeInTimeZone(subscription.trial_ends_at, timeZone)
  const chargedPriceText = `${BILLING_INTERVAL_NAMES[subscription.interval]} ${formatYen(BILLING_PRICES_YEN[subscription.interval])}（税込）`
  return `無料体験は ${trialEndsAt} に終わり、${chargedPriceText}を請求します。続けない場合は、それまでに解約してください`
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
