import type { ZodType, ZodTypeDef } from "zod"

export type SearchParamValue = string | string[] | undefined

export type SearchParams = Record<string, SearchParamValue>

/**
 * URL のクエリの 1 項目の値を 1 つの文字列にする。同じ名前のクエリが 2 つ以上あれば最初の値を、無ければ undefined を返す
 */
const pickFirstSearchParam = (value: SearchParamValue): string | undefined => (Array.isArray(value) ? value[0] : value)

/**
 * URL の値を API のクエリのスキーマ（の 1 項目）で読む。未指定はスキーマの既定値、不正なら fallback
 */
export const convertSearchParamBySchema = <T>(schema: ZodType<T, ZodTypeDef, unknown>, value: SearchParamValue, fallback: T): T => {
  const parsed = schema.safeParse(pickFirstSearchParam(value))
  return parsed.success ? parsed.data : fallback
}

/**
 * URL のクエリから絞り込みの文字を読む。前後の空白を除き、maxLength（API の上限。null なら上限なし）を超える分は切り詰める。空なら undefined
 */
export const convertSearchParamToKeyword = (value: SearchParamValue, maxLength: number | null): string | undefined => {
  const keyword = pickFirstSearchParam(value)?.trim()
  /**
   * API は上限を超えると 400 を返すので、切り詰めてから渡す
   */
  return keyword ? keyword.slice(0, maxLength ?? undefined) : undefined
}
