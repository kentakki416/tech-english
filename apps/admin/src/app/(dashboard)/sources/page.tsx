import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"

import { activeSourceCollectionRunStatusSchema } from "@repo/api-schema"

import { SourceFetchTypeTabs } from "@/components/features/source/SourceFetchTypeTabs"
import { SourceListTitle } from "@/components/features/source/SourceListTitle"
import { SourceTable } from "@/components/features/source/SourceTable"
import ComponentCard from "@/components/layout/ComponentCard"
import PageBreadcrumb from "@/components/layout/PageBreadCrumb"
import { sourceApi } from "@/features/source/source.api"
import { parseSourceListFetchType } from "@/features/source/source.params"
import { SOURCE_CREATE_PATHS, SOURCE_LIST_PATHS } from "@/features/source/source.paths"
import { primaryButtonClass } from "@/libs/ui-classes"

export const metadata: Metadata = {
  title: "ソース",
}

type Props = {
  searchParams: Promise<{ fetch_type?: string | string[] }>
}

const LIST_TITLE_TOOLTIPS = {
  github_repository: [
    { label: "登録", text: "「ソースを登録」で、問題の元にしたい GitHub リポジトリの URL を登録してください。登録時に、収集できるソースか（ライセンスなど）を自動でチェックし、問題なければソースに追加されます。" },
    { label: "収集", text: "編集画面の「今すぐ収集」を押すと、ソースから英文を取り込み、問題の元になる本文候補を作ります。" },
  ],
  website: [
    { label: "登録", text: "「ソースを登録」で、問題の元にしたいサイトの URL を登録してください。登録したサイトのページは、問題の一覧の「URL から追加」で取り込めます。" },
  ],
}

/**
 * ソース一覧を表示する。上の [GitHub] [サイト] のタブ（件数付き）で取得方法を切り替え、その取得方法のソースを表に出す。
 * 「ソースを登録」でその取得方法の登録の画面に移る
 */
export default async function SourcesPage({ searchParams }: Props) {
  /**
   * リクエストごとに API から取る（build 時に静的生成させない）
   */
  await connection()
  const [{ fetch_type: rawFetchType }, { sources }] = await Promise.all([searchParams, sourceApi.getList()])
  const fetchType = parseSourceListFetchType(rawFetchType)
  const sourceCountsByFetchType = {
    github_repository: sources.filter((source) => source.fetch_type === "github_repository").length,
    website: sources.filter((source) => source.fetch_type === "website").length,
  }

  return (
    <>
      <PageBreadcrumb pageTitle="ソース" />
      <div className="space-y-6">
        <ComponentCard title={<SourceListTitle tooltips={LIST_TITLE_TOOLTIPS[fetchType]} />}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SourceFetchTypeTabs counts={sourceCountsByFetchType} current={fetchType} hrefs={SOURCE_LIST_PATHS} />
            <Link className={primaryButtonClass} href={SOURCE_CREATE_PATHS[fetchType]}>ソースを登録</Link>
          </div>
          <SourceTable
            activeStatuses={activeSourceCollectionRunStatusSchema.options}
            fetchType={fetchType}
            sources={sources.filter((source) => source.fetch_type === fetchType)}
          />
        </ComponentCard>
      </div>
    </>
  )
}
