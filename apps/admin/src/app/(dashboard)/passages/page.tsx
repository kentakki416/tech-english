import type { Metadata } from "next"
import Link from "next/link"

import { adminPassageStatusSchema } from "@repo/api-schema"

import { PassageTable } from "@/components/features/passage/PassageTable"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { passageApi } from "@/features/passage/passage.api"
import { isLocalEnvironment } from "@/libs/environment"
import { primaryButtonClass } from "@/libs/ui-classes"

export const metadata: Metadata = {
  title: "問題",
}

type Props = {
  searchParams: Promise<{ status?: string | string[] }>
}

/**
 * 問題一覧を表示する。URL の `?status=` の状態（不正・未指定は下書き）の問題を表に出し、状態ごとの件数のカードで状態を切り替える。
 * ローカルでは「URL から追加」のボタンも出す
 */
export default async function PassagesPage({ searchParams }: Props) {
  const { status: rawStatus } = await searchParams
  const parsedStatus = adminPassageStatusSchema.safeParse(rawStatus)
  const status = parsedStatus.success ? parsedStatus.data : "draft"
  const passageList = await passageApi.getListByStatus(status)

  return (
    <>
      <PageBreadcrumb pageTitle="問題" />
      {isLocalEnvironment && (
        <div className="mb-6 flex justify-end">
          <Link className={primaryButtonClass} href="/passages/url-import">URL から追加</Link>
        </div>
      )}
      <PassageTable isTruncated={passageList.isTruncated} passages={passageList.passages} status={status} statusCounts={passageList.statusCounts} />
    </>
  )
}
