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
  type GetGrammarTestProgressResponse,
  getGrammarTestProgressResponseSchema,
  type SubmitGrammarTestRequest,
  type SubmitGrammarTestResponse,
  submitGrammarTestResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

const buildSectionPath = (sectionKey: string): string => `/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}`

const buildTestPath = (chapterKey: string): string => `/api/grammar-progress/tests/${encodeURIComponent(chapterKey)}`

/**
 * answer・complete・submitTest は client_activity_id で冪等なので、失敗したら同じ値で送り直してよい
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
  getTest: async (chapterKey: string): Promise<GetGrammarTestProgressResponse> =>
    getGrammarTestProgressResponseSchema.parse(await apiClient.get<unknown>(buildTestPath(chapterKey))),
  submitTest: async (chapterKey: string, input: SubmitGrammarTestRequest): Promise<SubmitGrammarTestResponse> =>
    submitGrammarTestResponseSchema.parse(await apiClient.post<unknown>(buildTestPath(chapterKey), input)),
}
