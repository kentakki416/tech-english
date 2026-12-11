import "server-only"

import { unstable_rethrow } from "next/navigation"

import {
  type AdminPassageStatus,
  type GetAdminPassageListResponse,
  getAdminPassageListResponseSchema,
  type GetAdminPassageResponse,
  getAdminPassageResponseSchema,
  type PublishAdminPassageResponse,
  publishAdminPassageResponseSchema,
  type RegenerateAdminPassageAudioResponse,
  regenerateAdminPassageAudioResponseSchema,
  type RegenerateAdminPassageResponse,
  regenerateAdminPassageResponseSchema,
  type RejectAdminPassageResponse,
  rejectAdminPassageResponseSchema,
  type ResolveAdminPassageAttentionResponse,
  resolveAdminPassageAttentionResponseSchema,
  type RestoreAdminPassageResponse,
  restoreAdminPassageResponseSchema,
  type RetryAdminPassageAudioResponse,
  retryAdminPassageAudioResponseSchema,
  type UnpublishAdminPassageResponse,
  unpublishAdminPassageResponseSchema,
  type UpdateAdminPassageRequest,
  type UpdateAdminPassageResponse,
  updateAdminPassageResponseSchema,
} from "@repo/api-schema"

import { apiClient, ApiClientError } from "@/libs/api-client"

const BASE_PATH = "/api/admin/passage"

/**
 * 一覧の 1 回の取得件数（API の上限）
 */
const LIST_PAGE_SIZE = 200

/**
 * 表（DataTable）は検索・Filter・ページ送りを画面内で行うため、1 つの状態の行をまとめて取る
 */
const MAX_LIST_ROWS = 1000

export type AdminPassageList = {
  /**
   * MAX_LIST_ROWS で打ち切ったか（その状態の行がまだ残っている）
   */
  isTruncated: boolean
  passages: GetAdminPassageListResponse["passages"]
  statusCounts: GetAdminPassageListResponse["status_counts"]
}

/**
 * 400 / 404 / 409 は apiClient の ApiClientError（status / body）で呼び出し側が見分ける
 */
export const passageApi = {
  /**
   * 問題の詳細（確認・修正の画面に出す本文・設問・語句・音声など）を取得する。問題が無ければ（404）null
   */
  getDetail: async (id: number): Promise<GetAdminPassageResponse | null> => {
    try {
      const raw = await apiClient.get<unknown>(`${BASE_PATH}/${id}`)
      return getAdminPassageResponseSchema.parse(raw)
    } catch (error) {
      unstable_rethrow(error)
      if (error instanceof ApiClientError && error.status === 404) return null
      throw error
    }
  },

  /**
   * 1 つの状態の行を、cursor をたどって最大 MAX_LIST_ROWS 件まで取る。並びは API の順のまま
   * （下書きは要確認 → 更新が古い順、それ以外は更新が新しい順）
   */
  getListByStatus: async (status: AdminPassageStatus): Promise<AdminPassageList> => {
    const passages: GetAdminPassageListResponse["passages"] = []
    let cursor: string | null = null
    let statusCounts: GetAdminPassageListResponse["status_counts"] | null = null
    let hasMore = true

    while (hasMore && passages.length < MAX_LIST_ROWS) {
      const params = new URLSearchParams({ limit: String(LIST_PAGE_SIZE), status })
      if (cursor !== null) params.set("cursor", cursor)
      const listPage: GetAdminPassageListResponse = getAdminPassageListResponseSchema.parse(
        await apiClient.get<unknown>(`${BASE_PATH}?${params.toString()}`),
      )
      passages.push(...listPage.passages)
      statusCounts ??= listPage.status_counts
      cursor = listPage.next_cursor
      hasMore = listPage.has_more && cursor !== null
    }

    return {
      isTruncated: hasMore || passages.length > MAX_LIST_ROWS,
      passages: passages.slice(0, MAX_LIST_ROWS),
      statusCounts: statusCounts ?? { collected: 0, draft: 0, failed: 0, generating: 0, published: 0, rejected: 0 },
    }
  },

  /**
   * 問題を公開する
   */
  publish: async (id: number): Promise<PublishAdminPassageResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/publish`, {})
    return publishAdminPassageResponseSchema.parse(raw)
  },

  /**
   * 問題を再生成する。生成した内容を消して収集済み（collected）に戻す（挑戦が 1 件でもあれば 409）
   */
  regenerate: async (id: number): Promise<RegenerateAdminPassageResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/regenerate`, {})
    return regenerateAdminPassageResponseSchema.parse(raw)
  },

  /**
   * 作成済みの読み上げの音声の作り直しを依頼する（ready のときだけ。それ以外の状態・音声の行が無ければ 409）。
   * 作り直すまでは前の音声のまま
   */
  regenerateAudio: async (id: number): Promise<RegenerateAdminPassageAudioResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/audio/regenerate`, {})
    return regenerateAdminPassageAudioResponseSchema.parse(raw)
  },

  /**
   * 問題を reason の理由で却下する
   */
  reject: async (id: number, reason: string): Promise<RejectAdminPassageResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/reject`, { reason })
    return rejectAdminPassageResponseSchema.parse(raw)
  },

  /**
   * 要確認の印を外す（解除済みでも 200）
   */
  resolveAttention: async (id: number): Promise<ResolveAdminPassageAttentionResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/attention/resolve`, {})
    return resolveAdminPassageAttentionResponseSchema.parse(raw)
  },

  /**
   * 却下を取り消す（設問があれば下書き、無ければ生成待ちに戻る）
   */
  restore: async (id: number): Promise<RestoreAdminPassageResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/restore`, {})
    return restoreAdminPassageResponseSchema.parse(raw)
  },

  /**
   * 失敗した読み上げの音声を pending に戻す（failed のときだけ。それ以外の状態・音声の行が無ければ 409）
   */
  retryAudio: async (id: number): Promise<RetryAdminPassageAudioResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/audio/retry`, {})
    return retryAdminPassageAudioResponseSchema.parse(raw)
  },

  /**
   * 公開した問題を非公開に戻す
   */
  unpublish: async (id: number): Promise<UnpublishAdminPassageResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/unpublish`, {})
    return unpublishAdminPassageResponseSchema.parse(raw)
  },

  /**
   * 問題の確認・修正の画面で直した内容（タイトル・難易度・制限時間・本文・設問・語句）を保存する
   */
  update: async (id: number, input: UpdateAdminPassageRequest): Promise<UpdateAdminPassageResponse> => {
    const raw = await apiClient.put<unknown>(`${BASE_PATH}/${id}`, input)
    return updateAdminPassageResponseSchema.parse(raw)
  },
}
