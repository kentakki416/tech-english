import type { Metadata } from "next"

import { BillingPortalForm } from "@/components/features/billing/BillingPortalForm"
import { PlanCheckoutSection } from "@/components/features/plan/PlanCheckoutSection"
import { PlanComparisonTable } from "@/components/features/plan/PlanComparisonTable"
import { Panel } from "@/components/ui/Panel"
import { TrackEvent } from "@/components/ui/TrackEvent"
import { describeCurrentPlan, describeTrialEndingNotice, formatPlanName, resolvePlanPageEntryPoint } from "@/features/plan/plan-page"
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
 * プランの画面。今のプランとその期間（決済の購読があればその状態と、支払いの管理を開くボタン。無料体験の終わりが近ければその知らせ）、
 * Free と Pro の比較の表、申し込みの区画を表示する。
 * 開いたときに、どこから来たか（?from=）を付けて plan_page_viewed を送る
 */
export default async function PlanPage({ searchParams }: Props) {
  const [[user, userPlan], { from }] = await Promise.all([
    Promise.all([getUser(), planApi.get()]).catch(redirectIfSessionRejected),
    searchParams,
  ])
  const trialEndingNotice = describeTrialEndingNotice(userPlan)

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
      <TrackEvent name="plan_page_viewed" properties={{ from: resolvePlanPageEntryPoint(from) }} />
      <h1 className="text-xl font-semibold text-fg">プラン</h1>
      <div className="mt-8 space-y-10">
        <Panel aria-labelledby="current-plan-heading">
          <h2 className="text-sm text-fg-muted" id="current-plan-heading">今のプラン</h2>
          <p className={`mt-1 text-3xl font-bold ${userPlan.plan === "pro" ? "text-select" : "text-fg"}`}>{formatPlanName(userPlan.plan)}</p>
          <p className="mt-2 text-sm text-pretty text-fg-muted">{describeCurrentPlan(userPlan, user.timezone)}</p>
          {/* 体験の終わる日時と金額はすぐ上の文が出すので、知らせは続けない場合の手順だけにする */}
          {trialEndingNotice !== null && <p className="mt-3 text-sm text-pretty text-warning [word-break:auto-phrase]">{trialEndingNotice}</p>}
          {userPlan.subscription !== null && <BillingPortalForm />}
        </Panel>

        <section aria-labelledby="comparison-heading">
          <h2 className="text-base font-semibold text-fg" id="comparison-heading">Free と Pro のちがい</h2>
          <p className="mt-1 mb-4 text-sm text-fg-muted">表にない機能は、Free と Pro で同じです。</p>
          <PlanComparisonTable currentPlan={userPlan.plan} labelledBy="comparison-heading" plans={userPlan.plans} />
        </section>

        <PlanCheckoutSection checkout={userPlan.checkout} timeZone={user.timezone} />
      </div>
    </main>
  )
}
