import type { GetAdminUserResponse } from "@repo/api-schema"

import type { BadgeColor } from "@/components/ui/badge/Badge"

const AUTH_PROVIDER_LABELS: Record<string, string> = {
  dev: "dev",
  github: "GitHub",
  google: "Google",
}

/**
 * ログイン方法（auth_accounts.provider）の表示名。知らない値はそのまま出す
 */
export const formatAuthProvider = (provider: string): string => AUTH_PROVIDER_LABELS[provider] ?? provider

/**
 * 名前が無い（null・空白だけ）ときに出す文字
 */
const NO_NAME_LABEL = "（名前なし）"

/**
 * ユーザーの名前があるかを返す。null・空文字・空白だけなら false（Google の名前は空文字のことがある）
 */
export const hasUserName = (name: string | null): name is string => (name?.trim() ?? "") !== ""

/**
 * ユーザーの名前の表示を返す。名前があれば前後の空白を除いた名前、無ければ「（名前なし）」
 */
export const formatUserName = (name: string | null): string => (hasUserName(name) ? name.trim() : NO_NAME_LABEL)

type GoalMetric = NonNullable<NonNullable<GetAdminUserResponse["stats"]["goal"]>["weekly_metric"]>

/**
 * 週の目標の単位（解いた問題の数 / 学習した分）
 */
export const GOAL_METRIC_UNITS: Record<GoalMetric, string> = {
  minutes: "分",
  passages: "問",
}

type UserPlan = GetAdminUserResponse["plan"]
type BillingSubscription = NonNullable<UserPlan["subscription"]>

export const PLAN_LABELS: Record<UserPlan["plan"], string> = {
  free: "Free",
  pro: "Pro",
}

/**
 * 決済の購読の支払いの期間の単位の表示名
 */
export const BILLING_INTERVAL_LABELS: Record<BillingSubscription["interval"], string> = {
  month: "月額",
  year: "年額",
}

/**
 * 決済の購読の状態（Stripe の status）の表示名と札の色
 */
export const SUBSCRIPTION_STATUS_LABELS: Record<BillingSubscription["status"], { color: BadgeColor, label: string }> = {
  active: { color: "success", label: "支払い中" },
  canceled: { color: "light", label: "解約済み" },
  incomplete: { color: "warning", label: "最初の支払いの途中" },
  incomplete_expired: { color: "light", label: "最初の支払いの期限切れ" },
  past_due: { color: "warning", label: "支払いの失敗" },
  paused: { color: "light", label: "一時停止" },
  trialing: { color: "info", label: "無料体験中" },
  unpaid: { color: "error", label: "未払い" },
}

/**
 * プランを変えた経路（手で変えた・決済）の表示名
 */
export const PLAN_CHANGE_SOURCE_LABELS: Record<GetAdminUserResponse["plan_changes"][number]["source"], string> = {
  manual: "手で変更",
  stripe: "決済（Stripe）",
}
