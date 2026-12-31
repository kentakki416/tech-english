// API のクエリの Zod のスキーマを読むので、client component の bundle に入らないよう server-only にする
import "server-only"

import { type AdminStatsPeriod, type GetAdminPassageStatsListQueryString, getAdminPassageStatsListQueryStringSchema } from "@repo/api-schema"

import { convertSearchParamBySchema, convertSearchParamToKeyword, type SearchParams, type SearchParamValue } from "@/libs/search-params"

/**
 * ダッシュボードの URL のクエリ（?period=&sort=&order=&page=&q=）。項目・既定値・検証は API のクエリのスキーマに従い、件数（limit）は API の既定値に任せる
 */
export type DashboardQuery = Omit<GetAdminPassageStatsListQueryString, "limit">

const QUERY_FIELDS = getAdminPassageStatsListQueryStringSchema.shape

const DEFAULT_QUERY: DashboardQuery = getAdminPassageStatsListQueryStringSchema.omit({ limit: true }).parse({})

/**
 * URL のクエリの `period` を集計の期間にする。不正・未指定は既定値
 */
export const convertSearchParamToPeriod = (value: SearchParamValue): AdminStatsPeriod =>
  convertSearchParamBySchema(QUERY_FIELDS.period, value, DEFAULT_QUERY.period)

/**
 * ダッシュボードの URL のクエリを、問題ごとの成績の取得の条件にする。不正・未指定の項目は既定値、絞り込みの文字は API の上限で切り詰める
 */
export const convertSearchParamsToDashboardQuery = (params: SearchParams): DashboardQuery => ({
  order: convertSearchParamBySchema(QUERY_FIELDS.order, params.order, DEFAULT_QUERY.order),
  page: convertSearchParamBySchema(QUERY_FIELDS.page, params.page, DEFAULT_QUERY.page),
  period: convertSearchParamToPeriod(params.period),
  q: convertSearchParamToKeyword(params.q, QUERY_FIELDS.q.unwrap().maxLength),
  sort: convertSearchParamBySchema(QUERY_FIELDS.sort, params.sort, DEFAULT_QUERY.sort),
})

/**
 * ダッシュボードの条件を URL のクエリにする。渡さなかった項目は既定値とし、既定値の項目はクエリに入れない
 */
const buildDashboardSearchParams = (query: Partial<DashboardQuery>): URLSearchParams => {
  const merged = { ...DEFAULT_QUERY, ...query }
  const params = new URLSearchParams()
  if (merged.period !== DEFAULT_QUERY.period) params.set("period", merged.period)
  if (merged.sort !== DEFAULT_QUERY.sort) params.set("sort", merged.sort)
  if (merged.order !== DEFAULT_QUERY.order) params.set("order", merged.order)
  if (merged.q) params.set("q", merged.q)
  if (merged.page !== DEFAULT_QUERY.page) params.set("page", String(merged.page))
  return params
}

/**
 * query の条件のダッシュボードの URL（`/?period=...`）を返す。条件がすべて既定値なら `/`
 */
export const buildDashboardHref = (query: Partial<DashboardQuery>): string => {
  const searchString = buildDashboardSearchParams(query).toString()
  return searchString ? `/?${searchString}` : "/"
}

/**
 * 絞り込みのフォームで一緒に送るクエリ（期間・並べ替え）を、名前と値の組で返す。既定値の項目は省き、ページは 1 に戻す
 */
export const buildDashboardSearchFormValues = (query: DashboardQuery): Record<string, string> =>
  Object.fromEntries(buildDashboardSearchParams({ ...query, page: DEFAULT_QUERY.page, q: undefined }))

/**
 * 問題の分析の画面の URL を返す。期間が既定値なら `?period=` を付けない
 */
export const buildPassageAnalyticsHref = (passageId: number, period: AdminStatsPeriod): string =>
  period === DEFAULT_QUERY.period ? `/analytics/passages/${passageId}` : `/analytics/passages/${passageId}?period=${period}`
