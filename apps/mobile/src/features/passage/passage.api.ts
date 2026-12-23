import { isAxiosError } from "axios"

import {
  type GetPassageListResponse,
  getPassageListResponseSchema,
  type GetPassageResponse,
  getPassageResponseSchema,
  getRandomPassageResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

import { buildPassageSearchParams, type PassageFilterQuery, type PassageListQuery } from "./passage-query"

/**
 * パスにクエリの文字列を付ける。クエリが空なら `?` を付けない
 */
const buildPathWithQuery = (path: string, queryString: string): string => (queryString ? `${path}?${queryString}` : path)

export const passageApi = {
  /**
   * 問題の詳細（出典・難易度・挑戦中の挑戦など。本文は含まない）を ID で取得する。下書き・存在しない ID は API が 404 を返す
   */
  getDetail: async (id: number): Promise<GetPassageResponse> => {
    const result = await apiClient.get(`/api/passage/${id}`)
    return getPassageResponseSchema.parse(result.data)
  },

  /**
   * 絞り込みの条件と cursor で、読解の一覧の 1 ページ（API の既定の 20 件）・続きの cursor・タグの一覧・絞り込み後の件数を取得する
   */
  getList: async (query: PassageListQuery): Promise<GetPassageListResponse> => {
    const result = await apiClient.get(buildPathWithQuery("/api/passage", buildPassageSearchParams(query)))
    return getPassageListResponseSchema.parse(result.data)
  },

  /**
   * 絞り込みの条件に合う問題から API がランダムに選んだ 1 問の ID を返す。条件に合う問題が無ければ（API の 404）null を返す
   */
  getRandom: async (filter: PassageFilterQuery): Promise<number | null> => {
    try {
      /**
       * 未挑戦のみは使わない（API が未挑戦から優先して選ぶ）
       */
      const result = await apiClient.get(buildPathWithQuery("/api/passage/random", buildPassageSearchParams({ ...filter, unattemptedOnly: false })))
      return getRandomPassageResponseSchema.parse(result.data).id
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) return null
      throw error
    }
  },
}
