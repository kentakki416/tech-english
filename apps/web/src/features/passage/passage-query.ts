import { type GetPassageListQueryString, getPassageListQueryStringSchema } from "@repo/api-schema"

/**
 * 問題一覧の絞り込みと URL のクエリの変換。Client Component の絞り込みからも使うので `server-only` を付けない
 */

/**
 * 絞り込みの条件（画面の URL・一覧の API・ランダムに 1 問で共通）
 */
export type PassageFilterQuery = {
  difficulty: GetPassageListQueryString["difficulty"]
  tag: GetPassageListQueryString["tag"]
  unattemptedOnly: GetPassageListQueryString["unattempted_only"]
}

export type PassageListQuery = PassageFilterQuery & { cursor?: string, limit?: number }

export const EMPTY_PASSAGE_FILTER: PassageFilterQuery = {
  difficulty: [],
  tag: [],
  unattemptedOnly: false,
}

/**
 * 問題一覧の絞り込みの条件が、1 つでも付いているかを返す
 */
export const isPassageFilterActive = (filter: PassageFilterQuery): boolean =>
  filter.unattemptedOnly || filter.difficulty.length > 0 || filter.tag.length > 0

/**
 * 画面の URL のクエリを、問題一覧の絞り込みの条件にする。同じ名前のクエリが複数あれば最初の値を使い、検証に失敗したら絞り込みなし（EMPTY_PASSAGE_FILTER）にする
 */
export const parsePassageSearchParams = (
  searchParams: Record<string, string | string[] | undefined> | URLSearchParams,
): PassageFilterQuery => {
  const queryEntries = searchParams instanceof URLSearchParams
    ? Object.fromEntries(searchParams)
    : Object.fromEntries(
      Object.entries(searchParams).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
    )
  const parsed = getPassageListQueryStringSchema.safeParse(queryEntries)
  /**
   * URL を手で壊しても 400 の画面にしない
   */
  if (!parsed.success) return EMPTY_PASSAGE_FILTER
  return {
    difficulty: parsed.data.difficulty,
    tag: parsed.data.tag,
    unattemptedOnly: parsed.data.unattempted_only,
  }
}

/**
 * 絞り込みの条件を API と同じ名前のクエリ（tag / difficulty / unattempted_only / cursor / limit）にする。
 * 空の条件は付けない。複数選択は並べ替えて、同じ条件が同じ文字列になるようにする
 */
export const buildPassageSearchParams = (query: PassageListQuery): URLSearchParams => {
  const params = new URLSearchParams()
  if (query.tag.length > 0) params.set("tag", [...query.tag].sort().join(","))
  if (query.difficulty.length > 0) params.set("difficulty", [...query.difficulty].sort().join(","))
  if (query.unattemptedOnly) params.set("unattempted_only", "true")
  if (query.cursor) params.set("cursor", query.cursor)
  if (query.limit !== undefined) params.set("limit", String(query.limit))
  return params
}

/**
 * 問題一覧の頁の URL を、絞り込みの条件をクエリに付けて作る
 */
export const buildPassageListPath = (filter: PassageFilterQuery): string => {
  const queryString = buildPassageSearchParams(filter).toString()
  return queryString ? `/passages?${queryString}` : "/passages"
}

/**
 * 絞り込みの条件を付けた「ランダムに 1 問」の頁の URL を作る。未挑戦のみの条件は付けない（api が未挑戦から優先して選ぶ）
 */
export const buildRandomPassagePath = (filter: PassageFilterQuery): string => {
  const queryString = buildPassageSearchParams({ ...filter, unattemptedOnly: false }).toString()
  return queryString ? `/passages/random?${queryString}` : "/passages/random"
}
