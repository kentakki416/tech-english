import "server-only"

import { type GetAdminUserListQueryString, getAdminUserListQueryStringSchema } from "@repo/api-schema"

import { convertSearchParamBySchema, convertSearchParamToKeyword, type SearchParams } from "@/libs/search-params"

/**
 * ユーザー一覧の URL のクエリ（?sort=&order=&page=&q=）。項目・既定値・検証は API のクエリのスキーマに従い、件数（limit）は API の既定値に任せる。
 * Zod のスキーマを使うので server-only（Client Component から import するとビルドで落ちる）
 */
export type UserListQuery = Omit<GetAdminUserListQueryString, "limit">

const QUERY_FIELDS = getAdminUserListQueryStringSchema.shape

const USER_LIST_KEYWORD_MAX_LENGTH = QUERY_FIELDS.q.unwrap().maxLength

/**
 * 既定値（登録日の新しい順・1 ページ目）
 */
const DEFAULT_QUERY: UserListQuery = getAdminUserListQueryStringSchema.omit({ limit: true }).parse({})

/**
 * ユーザー一覧の URL のクエリを、一覧の取得の条件にする。不正・未指定の項目は既定値、絞り込みの文字は API の上限で切り詰める
 */
export const convertSearchParamsToUserListQuery = (params: SearchParams): UserListQuery => ({
  order: convertSearchParamBySchema(QUERY_FIELDS.order, params.order, DEFAULT_QUERY.order),
  page: convertSearchParamBySchema(QUERY_FIELDS.page, params.page, DEFAULT_QUERY.page),
  q: convertSearchParamToKeyword(params.q, USER_LIST_KEYWORD_MAX_LENGTH),
  sort: convertSearchParamBySchema(QUERY_FIELDS.sort, params.sort, DEFAULT_QUERY.sort),
})

/**
 * ユーザー一覧の条件を URL のクエリにする。既定値の項目はクエリに入れない
 */
const buildUserListSearchParams = (query: UserListQuery): URLSearchParams => {
  const params = new URLSearchParams()
  if (query.sort !== DEFAULT_QUERY.sort) params.set("sort", query.sort)
  if (query.order !== DEFAULT_QUERY.order) params.set("order", query.order)
  if (query.q) params.set("q", query.q)
  if (query.page !== DEFAULT_QUERY.page) params.set("page", String(query.page))
  return params
}

/**
 * query の条件のユーザー一覧の URL（`/users?sort=...`）を返す。条件がすべて既定値なら `/users`
 */
export const buildUserListHref = (query: UserListQuery): string => {
  const searchString = buildUserListSearchParams(query).toString()
  return searchString ? `/users?${searchString}` : "/users"
}

/**
 * 絞り込みのフォームで一緒に送るクエリ（並べ替え）を、名前と値の組で返す。既定値の項目は省き、ページは 1 に戻す
 */
export const buildUserListSearchFormValues = (query: UserListQuery): Record<string, string> =>
  Object.fromEntries(buildUserListSearchParams({ ...query, page: DEFAULT_QUERY.page, q: undefined }))
