import type { Metadata } from "next"

import { PlanComparisonTable } from "@/components/features/plan/PlanComparisonTable"
import { Panel } from "@/components/ui/Panel"
import { TrackEvent } from "@/components/ui/TrackEvent"
import { describePlanPeriod, formatPlanName, resolvePlanPageEntryPoint } from "@/features/plan/plan-page"
import { planApi } from "@/features/plan/plan.api"
import { getUser } from "@/features/user/get-user"
import { redirectIfSessionRejected } from "@/libs/session"

export const metadata: Metadata = {
  title: "プラン",
}

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * プランの頁。今のプランとその期間、Free と Pro の比較の表、申し込みをまだ受け付けていないことを表示する。
 * 開いたときに、どこから来たか（?from=）を付けて plan_page_viewed を送る
 */
export default async function PlanPage({ searchParams }: Props) {
  const [[user, userPlan], { from }] = await Promise.all([
    Promise.all([getUser(), planApi.get()]).catch(redirectIfSessionRejected),
    searchParams,
  ])

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <TrackEvent name="plan_page_viewed" properties={{ from: resolvePlanPageEntryPoint(from) }} />
      <h1 className="text-xl font-semibold text-fg">プラン</h1>
      <div className="mt-8 space-y-10">
        <Panel aria-labelledby="current-plan-heading">
          <h2 className="text-sm text-fg-muted" id="current-plan-heading">今のプラン</h2>
          <p className={`mt-1 text-3xl font-bold ${userPlan.plan === "pro" ? "text-select" : "text-fg"}`}>{formatPlanName(userPlan.plan)}</p>
          <p className="mt-2 text-sm text-fg-muted">{describePlanPeriod(userPlan, user.timezone)}</p>
        </Panel>

        <section aria-labelledby="comparison-heading">
          <h2 className="text-base font-semibold text-fg" id="comparison-heading">Free と Pro のちがい</h2>
          <p className="mt-1 mb-4 text-sm text-fg-muted">表にない機能は、Free と Pro で同じです。</p>
          <PlanComparisonTable currentPlan={userPlan.plan} labelledBy="comparison-heading" plans={userPlan.plans} />
        </section>

        <section aria-labelledby="payment-heading">
          <h2 className="text-base font-semibold text-fg" id="payment-heading">申し込み</h2>
          <p className="mt-1 text-sm text-pretty text-fg-muted">お支払いの受付は、まだ始めていません。いまは Pro を申し込めず、料金がかかることもありません。</p>
        </section>
      </div>
    </main>
  )
}
