import type { Metadata } from "next"
import { notFound, unstable_rethrow } from "next/navigation"

import {
  activeSourceCollectionRunStatusSchema,
  allowedLicenseSchema,
  getSourcePathParamSchema,
  personalUseLicenseSchema,
} from "@repo/api-schema"

import { SourceEditForm } from "@/components/features/source/SourceEditForm"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { sourceApi } from "@/features/source/source.api"
import { tagApi } from "@/features/tag/tag.api"
import { ApiClientError } from "@/libs/api-client"

export const metadata: Metadata = {
  title: "ソースの編集",
}

type Props = {
  params: Promise<{ id: string }>
}

/**
 * URL のパスの id のソースの詳細を取得して返す。正の整数でない id（`abc`・`0`・`1e3` など）と、API が 404 を返す id は notFound にする
 */
const loadSource = async (id: string) => {
  if (!/^\d+$/.test(id)) notFound()
  const parsed = getSourcePathParamSchema.safeParse({ id })
  if (!parsed.success) notFound()

  try {
    return await sourceApi.getDetail(parsed.data.id)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof ApiClientError && error.status === 404) notFound()
    throw error
  }
}

/**
 * ソースの編集の画面を表示する。URL の id のソースの詳細と技術タグの一覧を、編集のフォーム（SourceEditForm）に渡す
 */
export default async function EditSourcePage({ params }: Props) {
  const { id } = await params
  const [detail, { tags }] = await Promise.all([loadSource(id), tagApi.getList()])

  return (
    <>
      <PageBreadcrumb pageTitle={`ソースの編集：${detail.source.name}`} />
      <SourceEditForm
        activeCollectionRunStatuses={activeSourceCollectionRunStatusSchema.options}
        allowedLicenses={allowedLicenseSchema.options}
        detail={detail}
        personalUseLicense={personalUseLicenseSchema.value}
        tags={tags}
      />
    </>
  )
}
