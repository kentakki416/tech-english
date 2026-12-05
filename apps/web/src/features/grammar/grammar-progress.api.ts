import "server-only"

import { type GetGrammarProgressResponse, getGrammarProgressResponseSchema } from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const grammarProgressApi = {
  get: async (): Promise<GetGrammarProgressResponse> =>
    getGrammarProgressResponseSchema.parse(await apiClient.get<unknown>("/api/grammar-progress")),
}
