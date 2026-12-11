import type { Metadata } from "next"
import { connection } from "next/server"

import { AssistCard } from "@/components/features/stats/AssistCard"
import { OverviewCards } from "@/components/features/stats/OverviewCards"
import { OverviewChart } from "@/components/features/stats/OverviewChart"
import { PassageStatsTable } from "@/components/features/stats/PassageStatsTable"
import { PeriodTabs } from "@/components/features/stats/PeriodTabs"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { statsApi } from "@/features/stats/stats.api"
import { buildDashboardHref, convertSearchParamsToDashboardQuery } from "@/features/stats/stats.params"
import type { SearchParams } from "@/libs/search-params"

export const metadata: Metadata = {
  title: "ダッシュボード",
}

type Props = {
  searchParams: Promise<SearchParams>
}

/**
 * ダッシュボードを表示する。URL のクエリの期間の全体の利用状況（数字のカード・推移のグラフ・アシストの利用率）と、問題ごとの成績の表を出す。
 * 期間のタブで期間を切り替え（ページは 1 に戻す）、表の並べ替え・絞り込み・ページ送りも URL のクエリで行う
 */
export default async function DashboardPage({ searchParams }: Props) {
  await connection()
  const query = convertSearchParamsToDashboardQuery(await searchParams)
  const [overview, passageStatsList] = await Promise.all([statsApi.getOverview(query.period), statsApi.getPassageList(query)])

  return (
    <>
      <PageBreadcrumb pageTitle="ダッシュボード" />
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PeriodTabs buildHref={period => buildDashboardHref({ ...query, page: 1, period })} current={query.period} />
          <p className="text-theme-sm text-gray-500 dark:text-gray-400">
            {overview.from} 〜 {overview.to}（日本時間）
          </p>
        </div>
        <OverviewCards overview={overview} />
        <div className="grid grid-cols-12 gap-4 md:gap-6">
          <div className="col-span-12 xl:col-span-8">
            <OverviewChart series={overview.series} />
          </div>
          <div className="col-span-12 xl:col-span-4">
            <AssistCard rates={overview.assist_rates} />
          </div>
        </div>
        <PassageStatsTable list={passageStatsList} query={query} />
      </div>
    </>
  )
}
