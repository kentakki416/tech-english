import "server-only"

import {
  type GetPassageListResponse,
  getPassageListResponseSchema,
  type GetPassageResponse,
  getPassageResponseSchema,
  type GetRandomPassageResponse,
  getRandomPassageResponseSchema,
} from "@repo/api-schema"

import { apiClient, ApiClientError } from "@/libs/api-client"

import { buildPassageSearchParams, type PassageFilterQuery, type PassageListQuery } from "./passage-query"

export const passageApi = {
  /**
   * 問題（id）の開始確認の概要（本文は含まない。出典・難易度・期限内の挑戦中など）を api から取得する
   */
  getDetail: async (id: number): Promise<GetPassageResponse> => {
    const raw = await apiClient.get<unknown>(`/api/passage/${id}`)
    return getPassageResponseSchema.parse(raw)
  },
  /**
   * 問題の一覧を、query の絞り込み・cursor・limit で api から取得する。limit を渡さなければ api の既定（20 件）
   */
  getList: async (query: PassageListQuery): Promise<GetPassageListResponse> => {
    const raw = await apiClient.get<unknown>(`/api/passage?${buildPassageSearchParams(query)}`)
    return getPassageListResponseSchema.parse(raw)
  },
  /**
   * filter に合う問題を 1 つ api に選ばせる（未挑戦のみの条件は付けない）。該当する問題が無ければ（api の 404）null
   */
  getRandom: async (filter: PassageFilterQuery): Promise<GetRandomPassageResponse | null> => {
    const params = buildPassageSearchParams({ ...filter, unattemptedOnly: false })
    const raw = await apiClient.get<unknown>(`/api/passage/random?${params}`).catch((error: unknown) => {
      if (error instanceof ApiClientError && error.status === 404) return null
      throw error
    })
    return raw === null ? null : getRandomPassageResponseSchema.parse(raw)
  },
}
