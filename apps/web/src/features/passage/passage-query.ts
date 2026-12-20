import { type GetPassageListQueryString, getPassageListQueryStringSchema } from "@repo/api-schema"

/**
 * 読解の一覧の絞り込みと URL のクエリの変換。Client Component の絞り込みからも使うので `server-only` を付けない
 */

/**
 * 絞り込みの条件（画面の URL・一覧の API・ランダムに 1 問で共通）
 */
export type PassageFilterQuery = {
  difficulty: GetPassageListQueryString["difficulty"]
  tag: GetPassageListQueryString["tag"]
  unattemptedOnly: GetPassageListQueryString["unattempted_only"]
}

export type PassageListSort = GetPassageListQueryString["sort"]

/**
 * 読解の一覧の頁の URL が持つ条件（絞り込みと並べ替え）
 */
export type PassageListCondition = PassageFilterQuery & { sort: PassageListSort }

export type PassageListQuery = PassageFilterQuery & { cursor?: string, limit?: number, sort?: PassageListSort }

export const EMPTY_PASSAGE_FILTER: PassageFilterQuery = {
  difficulty: [],
  tag: [],
  unattemptedOnly: false,
}

/**
 * api の既定と同じ並べ替え
 */
export const DEFAULT_PASSAGE_LIST_SORT: PassageListSort = "newest"

export const DEFAULT_PASSAGE_LIST_CONDITION: PassageListCondition = {
  ...EMPTY_PASSAGE_FILTER,
  sort: DEFAULT_PASSAGE_LIST_SORT,
}

/**
 * 読解の一覧の絞り込みの条件が、1 つでも付いているかを返す
 */
export const isPassageFilterActive = (filter: PassageFilterQuery): boolean =>
  filter.unattemptedOnly || filter.difficulty.length > 0 || filter.tag.length > 0

/**
 * 画面の URL のクエリを、読解の一覧の絞り込みと並べ替えの条件にする。同じ名前のクエリが複数あれば最初の値を使い、
 * 検証に失敗したら絞り込みなし・新しい順（DEFAULT_PASSAGE_LIST_CONDITION）にする
 */
export const parsePassageSearchParams = (
  searchParams: Record<string, string | string[] | undefined> | URLSearchParams,
): PassageListCondition => {
  const queryEntries = searchParams instanceof URLSearchParams
    ? Object.fromEntries(searchParams)
    : Object.fromEntries(
      Object.entries(searchParams).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
    )
  const parsed = getPassageListQueryStringSchema.safeParse(queryEntries)
  /**
   * URL を手で壊しても 400 の画面にしない
   */
  if (!parsed.success) return DEFAULT_PASSAGE_LIST_CONDITION
  return {
    difficulty: parsed.data.difficulty,
    sort: parsed.data.sort,
    tag: parsed.data.tag,
    unattemptedOnly: parsed.data.unattempted_only,
  }
}

/**
 * 条件を API と同じ名前のクエリ（tag / difficulty / unattempted_only / sort / cursor / limit）にする。
 * 空の条件と既定の並べ替えは付けない。複数選択は並べ替えて、同じ条件が同じ文字列になるようにする
 */
export const buildPassageSearchParams = (query: PassageListQuery): URLSearchParams => {
  const params = new URLSearchParams()
  if (query.tag.length > 0) params.set("tag", [...query.tag].sort().join(","))
  if (query.difficulty.length > 0) params.set("difficulty", [...query.difficulty].sort().join(","))
  if (query.unattemptedOnly) params.set("unattempted_only", "true")
  if (query.sort !== undefined && query.sort !== DEFAULT_PASSAGE_LIST_SORT) params.set("sort", query.sort)
  if (query.cursor) params.set("cursor", query.cursor)
  if (query.limit !== undefined) params.set("limit", String(query.limit))
  return params
}

/**
 * 読解の一覧の頁の URL を、絞り込みと並べ替えの条件をクエリに付けて作る
 */
export const buildPassageListPath = (condition: PassageListCondition): string => {
  const queryString = buildPassageSearchParams(condition).toString()
  return queryString ? `/passages?${queryString}` : "/passages"
}

/**
 * ランダムに 1 問の絞り込み（難易度とタグ）のクエリを作る。未挑戦のみの条件は付けない（api が未挑戦から優先して選ぶ）。
 * 一覧の条件を渡されても並べ替えは付けない
 */
export const buildRandomPassageSearchParams = (filter: PassageFilterQuery): URLSearchParams =>
  buildPassageSearchParams({ difficulty: filter.difficulty, tag: filter.tag, unattemptedOnly: false })

/**
 * 絞り込みの条件を付けた「ランダムに 1 問」の頁の URL を作る
 */
export const buildRandomPassagePath = (filter: PassageFilterQuery): string => {
  const queryString = buildRandomPassageSearchParams(filter).toString()
  return queryString ? `/passages/random?${queryString}` : "/passages/random"
}
