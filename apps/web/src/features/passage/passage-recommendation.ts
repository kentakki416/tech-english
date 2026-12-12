import type { GetRandomPassageResponse } from "@repo/api-schema"

import { buildRandomPassagePath, type PassageFilterQuery } from "./passage-query"

export type PassageRecommendation = {
  href: string
  label: string
  /**
   * 未挑戦の問題が残っていないことの知らせ。残っていれば null
   */
  note: string | null
}

/**
 * 問題一覧の上の「おすすめの 1 問」のボタンの行き先と文言を決める。recommended は難易度とタグの絞り込みで api が選んだ問題（選べなかったら null）。
 * 選べず一覧も空ならボタンを出さない（null を返す）。api が挑戦済みから選んだときは、未挑戦が残っていないことを知らせ、解き直しとして出す
 */
export const buildPassageRecommendation = (
  recommended: GetRandomPassageResponse | null,
  filter: PassageFilterQuery,
  totalCount: number,
): PassageRecommendation | null => {
  if (recommended === null) {
    /**
     * 一覧に問題があるのに選べなかったのは取得の失敗なので、押したときに選ぶ頁へ送る
     */
    return totalCount === 0 ? null : { href: buildRandomPassagePath(filter), label: "おすすめの 1 問", note: null }
  }
  if (!recommended.is_attempted) return { href: `/passages/${recommended.id}`, label: "おすすめの 1 問", note: null }
  /**
   * api は未挑戦のみの条件を受けないので、「この条件」は難易度とタグだけで決める
   */
  const isNarrowed = filter.difficulty.length > 0 || filter.tag.length > 0
  return {
    href: `/passages/${recommended.id}`,
    label: "おすすめの解き直し",
    note: isNarrowed ? "この条件の問題は全部挑戦しました" : "全部の問題に挑戦しました",
  }
}
