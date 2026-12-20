import type { ReactNode } from "react"

import type { GetAdminUserResponse } from "@repo/api-schema"

import Badge from "@/components/ui/badge/Badge"
import { BILLING_INTERVAL_LABELS, PLAN_CHANGE_SOURCE_LABELS, PLAN_LABELS, SUBSCRIPTION_STATUS_LABELS } from "@/features/user/user.labels"
import { formatDateTime } from "@/libs/date"
import { EMPTY_VALUE } from "@/libs/format-stats"

type UserPlan = GetAdminUserResponse["plan"]

/**
 * 更新を続ける購読の Pro の期限が、今の期間の終わりより後になることの説明。猶予の日数は、api の定数を変えたときに文が古くならないよう書かない
 */
const RENEWAL_GRACE_NOTE = "更新を続ける決済の購読では、今の期間の終わりに更新を待つ猶予を足した日時（更新されると延びる）"

/**
 * プラン（plan）の期限（endsAt）の表示を返す。Free は値が無い印（EMPTY_VALUE）、期限の無い Pro は「期限なし」
 */
const formatPlanEndsAt = (plan: UserPlan["plan"], endsAt: string | null): string => {
  if (plan === "free") return EMPTY_VALUE
  return endsAt === null ? "期限なし" : formatDateTime(endsAt)
}

/**
 * プランと購読のカードの、項目名（dt）と値（dd）の 1 組
 */
function PlanItem({ children, label }: { children: ReactNode, label: string }) {
  return (
    <div>
      <dt className="text-theme-xs text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-gray-800 dark:text-white/90">{children}</dd>
    </div>
  )
}

/**
 * ユーザーの詳細のプランと購読のカード。今のプランとその期限、決済の購読（状態・月額か年額か・今の期間の終わり・体験の終わり・解約の予約）と、
 * プランの変更の履歴の新しい順の数件を出す。日時は日本時間
 */
export function UserPlanCard({ plan, planChanges }: { plan: UserPlan, planChanges: GetAdminUserResponse["plan_changes"] }) {
  const { subscription } = plan
  return (
    <section className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/3">
      <div className="px-5 pt-5 sm:px-6 sm:pt-6">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">プランと購読</h3>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">日時は日本時間</p>
        <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
          <PlanItem label="今のプラン">
            <span className="flex flex-wrap items-center gap-2">
              <Badge color={plan.plan === "pro" ? "primary" : "light"} size="sm">{PLAN_LABELS[plan.plan]}</Badge>
              {plan.is_promo_pro && <span className="text-theme-xs font-normal text-gray-500 dark:text-gray-400">公開記念の期間だけで Pro</span>}
            </span>
          </PlanItem>
          <PlanItem label="Pro の期限">
            {formatPlanEndsAt(plan.plan, plan.ends_at)}
            {subscription !== null && <p className="mt-1 text-theme-xs font-normal text-gray-500 dark:text-gray-400">{RENEWAL_GRACE_NOTE}</p>}
          </PlanItem>
        </dl>
        <div className="mt-5 border-t border-gray-100 pt-5 dark:border-gray-800">
          <h4 className="text-theme-sm font-semibold text-gray-800 dark:text-white/90">決済の購読</h4>
          {subscription === null
            ? <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">決済の購読はありません</p>
            : (
              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                <PlanItem label="状態">
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge color={SUBSCRIPTION_STATUS_LABELS[subscription.status].color} size="sm">{SUBSCRIPTION_STATUS_LABELS[subscription.status].label}</Badge>
                    <span className="text-theme-xs font-normal text-gray-500 dark:text-gray-400">{subscription.status}</span>
                  </span>
                </PlanItem>
                <PlanItem label="支払いの単位">{BILLING_INTERVAL_LABELS[subscription.interval]}</PlanItem>
                <PlanItem label="今の期間の終わり">{formatDateTime(subscription.current_period_ends_at)}</PlanItem>
                <PlanItem label="体験の終わり">{subscription.trial_ends_at === null ? EMPTY_VALUE : formatDateTime(subscription.trial_ends_at)}</PlanItem>
                <PlanItem label="解約の予約">{subscription.cancel_at_period_end ? "あり（期間の終わりで購読が止まる）" : "なし"}</PlanItem>
              </dl>
            )}
        </div>
        <h4 className="mt-5 border-t border-gray-100 pt-5 text-theme-sm font-semibold text-gray-800 dark:border-gray-800 dark:text-white/90">プランの変更の履歴（新しい順）</h4>
        {planChanges.some(change => change.source === "stripe") && <p className="mt-1 text-theme-xs text-gray-500 dark:text-gray-400">変えた後の期限は、その時点の Pro の期限。{RENEWAL_GRACE_NOTE}</p>}
      </div>
      {planChanges.length === 0
        ? <p className="px-5 py-6 text-sm text-gray-500 sm:px-6 dark:text-gray-400">プランの変更はありません</p>
        : (
          <div className="custom-scrollbar mt-3 overflow-x-auto pb-2">
            <table className="min-w-full">
              <thead className="border-y border-gray-100 dark:border-white/5">
                <tr className="text-theme-xs text-gray-500 dark:text-gray-400">
                  <th className="px-5 py-3 text-start font-medium whitespace-nowrap sm:px-6">変えた日時</th>
                  <th className="px-5 py-3 text-start font-medium whitespace-nowrap">プラン</th>
                  <th className="px-5 py-3 text-start font-medium whitespace-nowrap">変えた後の期限</th>
                  <th className="px-5 py-3 text-start font-medium whitespace-nowrap">経路</th>
                  <th className="px-5 py-3 text-start font-medium">理由</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-theme-sm text-gray-500 dark:divide-white/5 dark:text-gray-400">
                {planChanges.map(change => (
                  <tr key={change.id}>
                    <td className="px-5 py-3 whitespace-nowrap tabular-nums sm:px-6">{formatDateTime(change.changed_at)}</td>
                    <td className="px-5 py-3 font-medium whitespace-nowrap text-gray-800 dark:text-white/90">{PLAN_LABELS[change.from_plan]} → {PLAN_LABELS[change.to_plan]}</td>
                    <td className="px-5 py-3 whitespace-nowrap tabular-nums">{formatPlanEndsAt(change.to_plan, change.ends_at)}</td>
                    <td className="px-5 py-3 whitespace-nowrap">{PLAN_CHANGE_SOURCE_LABELS[change.source]}</td>
                    <td className="min-w-56 px-5 py-3 break-all">{change.reason ?? EMPTY_VALUE}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </section>
  )
}
