import "server-only"

import {
  type AcknowledgePathCelebrationsRequest,
  type GetLearningPathResponse,
  getLearningPathResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const pathApi = {
  acknowledgeCelebrations: async (input: AcknowledgePathCelebrationsRequest): Promise<void> => {
    await apiClient.post<unknown>("/api/path/celebrations", input)
  },
  get: async (): Promise<GetLearningPathResponse> => {
    const raw = await apiClient.get<unknown>("/api/path")
    return getLearningPathResponseSchema.parse(raw)
  },
}
