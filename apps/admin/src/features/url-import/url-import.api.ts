import "server-only"

import {
  type CreateUrlImportRequest,
  type CreateUrlImportResponse,
  createUrlImportResponseSchema,
  type PreviewUrlImportRequest,
  type PreviewUrlImportResponse,
  previewUrlImportResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

const BASE_PATH = "/api/admin/url-import"

/**
 * URL から追加の API を呼ぶ。取り込めない理由は、400 の ApiClientError の body の details[0].code に入る
 */
export const urlImportApi = {
  /**
   * URL のページを本文候補として保存し、今回生成を優先した本文候補を返す
   */
  create: async (input: CreateUrlImportRequest): Promise<CreateUrlImportResponse> => {
    const raw = await apiClient.post<unknown>(BASE_PATH, input)
    return createUrlImportResponseSchema.parse(raw)
  },

  /**
   * URL のページを読んで塊に切り分け、保存せずに、塊ごとに保存したときにどうなるか（status）を返す
   */
  preview: async (input: PreviewUrlImportRequest): Promise<PreviewUrlImportResponse> => {
    const raw = await apiClient.post<unknown>(`${BASE_PATH}/preview`, input)
    return previewUrlImportResponseSchema.parse(raw)
  },
}
