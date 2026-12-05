import "server-only"

import {
  type AnswerGrammarExerciseRequest,
  type AnswerGrammarExerciseResponse,
  answerGrammarExerciseResponseSchema,
  type CompleteGrammarSectionRequest,
  type CompleteGrammarSectionResponse,
  completeGrammarSectionResponseSchema,
  type GetGrammarProgressResponse,
  getGrammarProgressResponseSchema,
  type GetGrammarSectionProgressResponse,
  getGrammarSectionProgressResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

const buildSectionPath = (sectionKey: string): string => `/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}`

/**
 * answer と complete は client_activity_id で冪等なので、失敗したら同じ値で送り直してよい
 */
export const grammarProgressApi = {
  answer: async (sectionKey: string, input: AnswerGrammarExerciseRequest): Promise<AnswerGrammarExerciseResponse> =>
    answerGrammarExerciseResponseSchema.parse(await apiClient.post<unknown>(`${buildSectionPath(sectionKey)}/answers`, input)),
  complete: async (sectionKey: string, input: CompleteGrammarSectionRequest): Promise<CompleteGrammarSectionResponse> =>
    completeGrammarSectionResponseSchema.parse(await apiClient.post<unknown>(`${buildSectionPath(sectionKey)}/complete`, input)),
  get: async (): Promise<GetGrammarProgressResponse> =>
    getGrammarProgressResponseSchema.parse(await apiClient.get<unknown>("/api/grammar-progress")),
  getSection: async (sectionKey: string): Promise<GetGrammarSectionProgressResponse> =>
    getGrammarSectionProgressResponseSchema.parse(await apiClient.get<unknown>(buildSectionPath(sectionKey))),
}
