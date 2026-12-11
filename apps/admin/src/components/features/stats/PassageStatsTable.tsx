import Link from "next/link"

import type { AdminPassageStatsSort, GetAdminPassageStatsListResponse } from "@repo/api-schema"

import {
  PaginationLinks,
  SortableHeaderCell,
  tableCellClass,
  tableFrameClass,
  tableHeadCellClass,
  TableSearchForm,
  tableToolbarClass,
} from "@/components/ui/table/LinkTableParts"
import { PASSAGE_DIFFICULTY_LABELS } from "@/features/passage/passage.labels"
import { PASSAGE_STATS_LABELS } from "@/features/stats/stats.labels"
import { buildDashboardHref, buildDashboardSearchFormValues, buildPassageAnalyticsHref, type DashboardQuery } from "@/features/stats/stats.params"
import { formatDate } from "@/libs/date"
import { convertRateToPercent, EMPTY_VALUE, formatAssistRates, formatCount, formatElapsedWithLimit, formatRate, formatRowRange } from "@/libs/format-stats"

import { PassageStatsStatusBadge } from "./PassageStatsStatusBadge"

/**
 * 正答率（表示の整数の %）がこれより低い問題は橙で示す（難しすぎる問題を見つけやすくする）
 */
const LOW_CORRECT_RATE_PERCENT = 50

/**
 * 問題の正答率が低いかを判定する。丸めた整数の % が LOW_CORRECT_RATE_PERCENT 未満なら true（49.5% は 50% として扱う）で、正答率が無ければ false
 */
const isLowCorrectRate = (rate: number | null): boolean =>
  rate !== null
  /**
   * 色分けの判定も、表示（formatRate）と同じ丸めた値でする。丸める前の比率で比べると、50% と表示した問題が橙になるため
   */
  && convertRateToPercent(rate) < LOW_CORRECT_RATE_PERCENT

/**
 * 並べ替えのできる列（見出しの順）
 */
const SORTABLE_COLUMNS: { label: string, sort: AdminPassageStatsSort }[] = [
  { label: PASSAGE_STATS_LABELS.solvedUsers, sort: "solved_users" },
  { label: PASSAGE_STATS_LABELS.solvedAttempts, sort: "solved_attempts" },
  { label: PASSAGE_STATS_LABELS.correctRate, sort: "correct_rate" },
  { label: PASSAGE_STATS_LABELS.averageElapsedSeconds, sort: "average_elapsed_seconds" },
  { label: PASSAGE_STATS_LABELS.overtimeRate, sort: "overtime_rate" },
]

/**
 * 問題ごとの成績の表が空のときの見出しと説明を返す。件数はあるのにこのページに無いとき・絞り込みの文字があるとき・それ以外で文を変える
 */
const buildEmptyMessage = (total: number, q: string | undefined): { description: string, title: string } => {
  if (total > 0) return { description: "Previous で最後のページに戻れます。", title: "このページには問題がありません" }
  if (q) return { description: "絞り込みの文字を変えてください。", title: "条件に合う問題がありません" }
  return { description: "公開中の問題と、期間内に解かれた問題を出します。", title: "問題がありません" }
}

/**
 * ダッシュボードの問題ごとの成績の表。並べ替え・絞り込み・ページ送りは URL のクエリを変えるリンクで行い、API が返した 1 ページ分を出す。
 * タイトルを押すと、同じ期間の問題の分析を開く
 */
export function PassageStatsTable({ list, query }: { list: GetAdminPassageStatsListResponse, query: DashboardQuery }) {
  const totalPages = Math.max(1, Math.ceil(list.total / list.limit))
  const emptyMessage = buildEmptyMessage(list.total, query.q)
  /**
   * sort の列で並べ替える URL を返す。今その列の降順なら昇順、それ以外は降順にし、1 ページ目に戻す
   */
  const buildSortHref = (sort: AdminPassageStatsSort) =>
    buildDashboardHref({ ...query, order: query.sort === sort && query.order === "desc" ? "asc" : "desc", page: 1, sort })
  /**
   * 並べ替えのできる列の見出しのセルを作る。今の並べ替えの列なら向きの印を付ける
   */
  const renderSortableHeader = (sort: AdminPassageStatsSort, label: string) => (
    <SortableHeaderCell key={sort} href={buildSortHref(sort)} isActive={query.sort === sort} label={label} order={query.order} />
  )

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">問題ごとの成績</h3>
        <p className="mt-1 text-theme-sm text-gray-500 dark:text-gray-400">公開中の問題と、期間内に解かれた問題。タイトルを押すと設問ごとの分析を開きます。</p>
      </div>
      <div className={tableFrameClass}>
        <div className={tableToolbarClass}>
          <span className="text-theme-sm text-gray-500 dark:text-gray-400">{formatCount(list.total)} 件</span>
          <TableSearchForm
            action="/"
            hiddenValues={buildDashboardSearchFormValues(query)}
            placeholder="タイトルで絞り込む"
            query={query.q}
          />
        </div>
        <div className="custom-scrollbar overflow-x-auto">
          <table className="min-w-full">
            <thead className="border-b border-gray-100 dark:border-white/5">
              <tr>
                <th className={tableHeadCellClass}>タイトル</th>
                <th className={tableHeadCellClass}>状態</th>
                <th className={tableHeadCellClass}>難易度</th>
                {SORTABLE_COLUMNS.map(column => renderSortableHeader(column.sort, column.label))}
                <th className={tableHeadCellClass}>{PASSAGE_STATS_LABELS.assistRates}</th>
                {renderSortableHeader("published_at", PASSAGE_STATS_LABELS.publishedAt)}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5">
              {list.passages.map(passage => (
                <tr key={passage.id} className="hover:bg-gray-50 dark:hover:bg-white/2">
                  <td className="min-w-64 px-5 py-4 text-theme-sm">
                    <Link className="font-medium text-gray-800 hover:text-brand-500 dark:text-white/90" href={buildPassageAnalyticsHref(passage.id, query.period)}>
                      {passage.title}
                    </Link>
                    <p className="mt-0.5 text-theme-xs text-gray-400">{passage.source.name}</p>
                  </td>
                  <td className={tableCellClass}>
                    <PassageStatsStatusBadge status={passage.status} />
                  </td>
                  <td className={tableCellClass}>{passage.difficulty === null ? EMPTY_VALUE : PASSAGE_DIFFICULTY_LABELS[passage.difficulty]}</td>
                  <td className={`${tableCellClass} font-medium text-gray-800 dark:text-white/90`}>{formatCount(passage.solved_users)}</td>
                  <td className={tableCellClass}>{formatCount(passage.solved_attempts)}</td>
                  <td className={`${tableCellClass} ${isLowCorrectRate(passage.correct_rate) ? "font-medium text-warning-600 dark:text-orange-400" : ""}`}>
                    {formatRate(passage.correct_rate)}
                  </td>
                  <td className={tableCellClass}>{formatElapsedWithLimit(passage.average_elapsed_seconds, passage.time_limit_seconds)}</td>
                  <td className={tableCellClass}>{formatRate(passage.overtime_rate)}</td>
                  <td className={tableCellClass}>{formatAssistRates(passage.assist_rates)}</td>
                  <td className={tableCellClass}>{passage.published_at === null ? EMPTY_VALUE : formatDate(passage.published_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {list.passages.length === 0 && (
          <div className="px-5 py-12 text-center">
            <p className="text-base font-medium text-gray-800 dark:text-white/90">{emptyMessage.title}</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{emptyMessage.description}</p>
          </div>
        )}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-100 px-5 py-4 xl:flex-row dark:border-white/5">
          <span className="text-theme-sm text-gray-500 dark:text-gray-400">
            {formatRowRange({ limit: list.limit, page: list.page, rowCount: list.passages.length, total: list.total }, "件")}
          </span>
          <PaginationLinks buildHref={page => buildDashboardHref({ ...query, page })} page={list.page} totalPages={totalPages} />
        </div>
      </div>
    </div>
  )
}
