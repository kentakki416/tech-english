import { connection } from "next/server"

import { allowedLicenseSchema, type GetSourceResponse, personalUseLicenseSchema } from "@repo/api-schema"

import { SourceCreateForm } from "@/components/features/source/SourceCreateForm"
import { SourceFetchTypeTabs } from "@/components/features/source/SourceFetchTypeTabs"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { SOURCE_CREATE_PATHS } from "@/features/source/source.paths"
import { tagApi } from "@/features/tag/tag.api"

/**
 * ソースの登録の画面（取得方法の切り替えと登録のフォーム）。タグの一覧を API から取り、ライセンスの選択肢と一緒にフォームに渡す
 */
export async function SourceCreatePage({ fetchType }: { fetchType: GetSourceResponse["source"]["fetch_type"] }) {
  /**
   * タグの一覧をリクエストごとに API から取る（build 時に静的生成させない）
   */
  await connection()
  const { tags } = await tagApi.getList()

  return (
    <>
      <PageBreadcrumb pageTitle="ソースの登録" />
      <div className="mb-6">
        <SourceFetchTypeTabs current={fetchType} hrefs={SOURCE_CREATE_PATHS} />
      </div>
      <SourceCreateForm
        allowedLicenses={allowedLicenseSchema.options}
        fetchType={fetchType}
        personalUseLicense={personalUseLicenseSchema.value}
        tags={tags}
      />
    </>
  )
}
