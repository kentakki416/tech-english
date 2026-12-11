import "server-only"

import {
  type CreateSourceRequest,
  type CreateSourceCollectionRunResponse,
  createSourceCollectionRunResponseSchema,
  type CreateSourceResponse,
  createSourceResponseSchema,
  type GetSourceListResponse,
  getSourceListResponseSchema,
  type GetSourceResponse,
  getSourceResponseSchema,
  type SuggestSourceQueryString,
  type SuggestSourceResponse,
  suggestSourceResponseSchema,
  type UpdateSourceRequest,
  type UpdateSourceResponse,
  updateSourceResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

const BASE_PATH = "/api/admin/source"

/**
 * 404 / 409 は apiClient の ApiClientError（status）で呼び出し側が見分ける
 */
export const sourceApi = {
  /**
   * ソースを登録し、登録したソースを返す
   */
  create: async (input: CreateSourceRequest): Promise<CreateSourceResponse> => {
    const raw = await apiClient.post<unknown>(BASE_PATH, input)
    return createSourceResponseSchema.parse(raw)
  },

  /**
   * ソースを削除する
   */
  delete: async (id: number): Promise<void> => {
    await apiClient.delete(`${BASE_PATH}/${id}`)
  },

  /**
   * ソースの詳細（編集の画面に出す設定と、最後の収集の状態）を取得する
   */
  getDetail: async (id: number): Promise<GetSourceResponse> => {
    const raw = await apiClient.get<unknown>(`${BASE_PATH}/${id}`)
    return getSourceResponseSchema.parse(raw)
  },

  /**
   * ソースの一覧を取得する
   */
  getList: async (): Promise<GetSourceListResponse> => {
    const raw = await apiClient.get<unknown>(BASE_PATH)
    return getSourceListResponseSchema.parse(raw)
  },

  /**
   * 今すぐ収集を依頼し、queued の記録を返す（収集は worker が裏で行う）
   */
  requestCollection: async (id: number): Promise<CreateSourceCollectionRunResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/${id}/collection-runs`, {})
    return createSourceCollectionRunResponseSchema.parse(raw)
  },

  /**
   * 登録の画面の取得方法と URL から登録の初期値を取る。401 は redirect せずに ApiClientError で投げる（ブラウザの fetch から呼ぶ Route Handler が 401 を返すため）
   */
  suggest: async (query: SuggestSourceQueryString): Promise<SuggestSourceResponse> => {
    const params = new URLSearchParams({ fetch_type: query.fetch_type, url: query.url })
    const raw = await apiClient.get<unknown>(`${BASE_PATH}/suggestion?${params.toString()}`, { onUnauthorized: "throw" })
    return suggestSourceResponseSchema.parse(raw)
  },

  /**
   * ソースの設定を更新し、更新したソースを返す
   */
  update: async (id: number, input: UpdateSourceRequest): Promise<UpdateSourceResponse> => {
    const raw = await apiClient.put<unknown>(`${BASE_PATH}/${id}`, input)
    return updateSourceResponseSchema.parse(raw)
  },
}
