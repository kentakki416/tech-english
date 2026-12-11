"use client"

import Link from "next/link"
import { useState } from "react"

import type { GetSourceListResponse } from "@repo/api-schema"

import { SourceDeleteModal } from "@/components/features/source/SourceDeleteModal"
import { TagChip } from "@/components/features/tag/TagChip"
import Badge from "@/components/ui/badge/Badge"
import { type Column, DataTable, type FilterConfig } from "@/components/ui/table"
import { formatLicenseLabel, SOURCE_COLLECTION_RUN_STATUS_LABELS, type SourceCollectionRunStatus } from "@/features/source/source.labels"
import { useCollectionRunRefresh } from "@/hooks/useCollectionRunRefresh"
import { formatDateTime } from "@/libs/date"

type SourceListItem = GetSourceListResponse["sources"][number]

type SourceFetchType = SourceListItem["fetch_type"]

type SourceRow = SourceListItem & {
  lastCollectedLabel: string | null
  origin: string
  statusLabel: string
}

const COUNT_LABELS = [
  { key: "collected", label: "収集済み" },
  { key: "draft", label: "下書き" },
  { key: "published", label: "公開" },
  { key: "rejected", label: "却下" },
] as const

const SOURCE_COLUMN: Column<SourceRow> = {
  header: "ソース",
  render: (row) => (
    <div>
      <Link className="font-medium text-gray-800 hover:text-brand-500 dark:text-white/90" href={`/sources/${row.id}`}>
        {row.name}
      </Link>
      <p className="mt-0.5 font-mono text-theme-xs text-gray-400">{row.origin}</p>
      {row.tags.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {row.tags.map((tag) => <TagChip key={tag.id} color={tag.color} name={tag.name} />)}
        </div>
      )}
    </div>
  ),
}

const LICENSE_COLUMN: Column<SourceRow> = {
  className: "px-5 py-4 text-theme-sm whitespace-nowrap text-gray-500 dark:text-gray-400",
  header: "ライセンス",
  render: (row) => formatLicenseLabel(row.license_spdx),
}

const STATUS_COLUMN: Column<SourceRow> = {
  className: "px-5 py-4 text-theme-sm whitespace-nowrap",
  header: "状態",
  render: (row) => <Badge color={row.is_enabled ? "success" : "light"} size="sm">{row.statusLabel}</Badge>,
}

const LAST_COLLECTED_COLUMN: Column<SourceRow> = {
  className: "px-5 py-4 text-theme-sm whitespace-nowrap text-gray-500 dark:text-gray-400",
  header: "最終収集",
  render: (row) => (
    <div className="space-y-1">
      {row.latest_collection_run && (
        <Badge color={SOURCE_COLLECTION_RUN_STATUS_LABELS[row.latest_collection_run.status].color} size="sm">
          {SOURCE_COLLECTION_RUN_STATUS_LABELS[row.latest_collection_run.status].label}
        </Badge>
      )}
      <p>{row.lastCollectedLabel ?? <span className="text-gray-400">未収集</span>}</p>
    </div>
  ),
}

const PASSAGE_COUNTS_COLUMN: Column<SourceRow> = {
  header: "本文候補",
  render: (row) => (
    <div className="flex gap-3 whitespace-nowrap">
      {COUNT_LABELS.map((item) => (
        <span key={item.key} className="text-theme-xs">
          <span className="text-gray-400">{item.label}</span>
          <span className="ml-1 font-medium text-gray-800 tabular-nums dark:text-white/90">{row.passage_counts[item.key]}</span>
        </span>
      ))}
    </div>
  ),
}

/**
 * ソース一覧の表の操作の列（編集へのリンクと削除のボタン）を作る。削除を押すと、その行を openDeleteModal に渡す
 */
const buildActionColumn = (openDeleteModal: (source: SourceRow) => void): Column<SourceRow> => ({
  className: "px-5 py-4 text-right text-theme-sm whitespace-nowrap",
  header: "",
  render: (row) => (
    <div className="flex justify-end gap-4">
      <Link className="font-medium text-brand-500 hover:text-brand-600" href={`/sources/${row.id}`}>
        編集
      </Link>
      <button aria-label={`${row.name} を削除`} className="font-medium text-error-600 hover:text-error-700 dark:text-error-500" onClick={() => openDeleteModal(row)} type="button">削除</button>
    </div>
  ),
})

/**
 * ソース一覧の表の列を、取得方法に合わせて作る。サイトのソースは状態と最終収集の列を出さない
 */
const buildColumns = (fetchType: SourceFetchType, openDeleteModal: (source: SourceRow) => void): Column<SourceRow>[] => {
  const actionColumn = buildActionColumn(openDeleteModal)
  /**
   * サイトのソースは収集しない（常に「収集しない」・最終収集は無い）ので、状態と最終収集の列を出さない
   */
  return fetchType === "website"
    ? [SOURCE_COLUMN, LICENSE_COLUMN, PASSAGE_COUNTS_COLUMN, actionColumn]
    : [SOURCE_COLUMN, LICENSE_COLUMN, STATUS_COLUMN, LAST_COLLECTED_COLUMN, PASSAGE_COUNTS_COLUMN, actionColumn]
}

const FILTERS: Record<SourceFetchType, FilterConfig<SourceRow>[]> = {
  github_repository: [{ key: "statusLabel", label: "状態", options: [{ label: "有効", value: "有効" }, { label: "無効", value: "無効" }] }],
  website: [],
}

const EMPTY_DESCRIPTIONS: Record<SourceFetchType, string> = {
  github_repository: "GitHub のリポジトリを登録し、編集画面の「今すぐ収集」で本文候補を作ります。",
  website: "サイトを登録すると、URL から追加でそのサイトのページを取り込めます。",
}

const SEARCH_PLACEHOLDERS: Record<SourceFetchType, string> = {
  github_repository: "ソース名・リポジトリ",
  website: "ソース名・サイトの URL",
}

/**
 * ソース一覧の状態の列の文言を返す。GitHub のソースは有効・無効、サイトのソースは「収集しない」
 */
const buildStatusLabel = (source: SourceListItem): string => {
  /**
   * サイトのソースは収集しない（常に無効）ので、有効・無効ではなく「収集しない」と出す
   */
  if (source.fetch_type === "website") return "収集しない"
  return source.is_enabled ? "有効" : "無効"
}

/**
 * API のソース 1 件を、表の行（取得元・状態の文言・最終収集の日時の表示を足したもの）に変える
 */
const convertSourceToRow = (source: SourceListItem): SourceRow => ({
  ...source,
  lastCollectedLabel: source.last_collected_at ? formatDateTime(source.last_collected_at) : null,
  /**
   * 取得元は取得方法でないほうが null なので、ある方を使う
   */
  origin: source.repository ?? source.site_url ?? "",
  statusLabel: buildStatusLabel(source),
})

/**
 * ソース一覧の表（1 つの取得方法のソース）。検索・Filter で絞り込み（ページ送りなし）、行の「削除」で確認のモーダルを開く。
 * 収集中のソースがある間は画面を読み直し、結果に切り替える
 */
export function SourceTable({ activeStatuses, fetchType, sources }: {
  /**
   * 収集中の状態の値（@repo/api-schema の値を Server Component から受け取る）
   */
  activeStatuses: readonly SourceCollectionRunStatus[]
  fetchType: SourceFetchType
  sources: SourceListItem[]
}) {
  const rows = sources.map(convertSourceToRow)
  const [deletingSource, setDeletingSource] = useState<SourceListItem | null>(null)
  useCollectionRunRefresh(sources.some((source) => source.latest_collection_run !== null && activeStatuses.includes(source.latest_collection_run.status)))

  return (
    <>
      {/**
        * [GitHub] [サイト] はクエリだけが変わる遷移でこの部品が作り直されないので、取得方法を key にして検索の文字と Filter を消す
        */}
      <DataTable
        key={fetchType}
        columns={buildColumns(fetchType, setDeletingSource)}
        data={rows}
        emptyMessage={
          <div>
            <p className="text-base font-medium text-gray-800 dark:text-white/90">まだソースがありません</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{EMPTY_DESCRIPTIONS[fetchType]}</p>
          </div>
        }
        filters={FILTERS[fetchType]}
        getRowKey={(row) => row.id}
        search={{ filterKeys: ["name", "origin"], placeholder: SEARCH_PLACEHOLDERS[fetchType] }}
      />
      {/**
        * 削除のモーダルには読み直した最新の行を渡す（開いている間に収集が終わったら削除できるように）。ほかの管理者が消して行が無くなったら、開いた時点の行のまま理由を出す
        */}
      {deletingSource && (
        <SourceDeleteModal
          key={deletingSource.id}
          activeStatuses={activeStatuses}
          onClose={() => setDeletingSource(null)}
          source={sources.find((source) => source.id === deletingSource.id) ?? deletingSource}
        />
      )}
    </>
  )
}
