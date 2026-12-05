import "server-only"

import { type GetLearningPathResponse, getLearningPathResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const pathApi = {
  get: async (): Promise<GetLearningPathResponse> => {
    const raw = await apiClient.get<unknown>("/api/path")
    return getLearningPathResponseSchema.parse(raw)
  },
}
