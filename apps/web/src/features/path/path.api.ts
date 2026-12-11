import "server-only"

import {
  type AcknowledgePathCelebrationsRequest,
  type GetLearningPathResponse,
  getLearningPathResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const pathApi = {
  /**
   * 学習パスのマス（input の tile_keys）の演出を見せたことを api に記録する
   */
  acknowledgeCelebrations: async (input: AcknowledgePathCelebrationsRequest): Promise<void> => {
    await apiClient.post<unknown>("/api/path/celebrations", input)
  },
  /**
   * 自分の学習パスのボード（ユニットとマスの並び・現在地・演出をまだ見せていないマス）を api から取得する
   */
  get: async (): Promise<GetLearningPathResponse> => {
    const raw = await apiClient.get<unknown>("/api/path")
    return getLearningPathResponseSchema.parse(raw)
  },
}
