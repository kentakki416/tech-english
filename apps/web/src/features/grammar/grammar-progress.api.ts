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

/**
 * 節（sectionKey）の自分の進みの api の path を作る
 */
const buildSectionPath = (sectionKey: string): string => `/api/grammar-progress/sections/${encodeURIComponent(sectionKey)}`

/**
 * 章（chapterKey）の章末テストの自分の進みの api の path を作る
 */
const buildTestPath = (chapterKey: string): string => `/api/grammar-progress/tests/${encodeURIComponent(chapterKey)}`

/**
 * answer・complete・submitTest は client_activity_id で冪等なので、失敗したら同じ値で送り直してよい
 */
export const grammarProgressApi = {
  /**
   * 節の練習問題 1 問の答え（input）を api に記録し、正誤と節の完了の状態を返す
   */
  answer: async (sectionKey: string, input: AnswerGrammarExerciseRequest): Promise<AnswerGrammarExerciseResponse> =>
    answerGrammarExerciseResponseSchema.parse(await apiClient.post<unknown>(`${buildSectionPath(sectionKey)}/answers`, input)),
  /**
   * 節を完了したことを api に記録し、初めての完了かと報酬（XP・連続日数など）を返す
   */
  complete: async (sectionKey: string, input: CompleteGrammarSectionRequest): Promise<CompleteGrammarSectionResponse> =>
    completeGrammarSectionResponseSchema.parse(await apiClient.post<unknown>(`${buildSectionPath(sectionKey)}/complete`, input)),
  /**
   * 自分の文法の進み（始めた節・章末テストを採点した章・今のプランで問題に鍵のかかる章）を api から取得する
   */
  get: async (): Promise<GetGrammarProgressResponse> =>
    getGrammarProgressResponseSchema.parse(await apiClient.get<unknown>("/api/grammar-progress")),
  /**
   * 節（sectionKey）の自分の状態（完了したか・答えた設問）を api から取得する
   */
  getSection: async (sectionKey: string): Promise<GetGrammarSectionProgressResponse> =>
    getGrammarSectionProgressResponseSchema.parse(await apiClient.get<unknown>(buildSectionPath(sectionKey))),
  /**
   * 章（chapterKey）の章末テストの自分の状態（最高点・合格・前回の採点）を api から取得する
   */
  getTest: async (chapterKey: string): Promise<GetGrammarTestProgressResponse> =>
    getGrammarTestProgressResponseSchema.parse(await apiClient.get<unknown>(buildTestPath(chapterKey))),
  /**
   * 章末テストの答え（input）を api で採点し、正解の数・合格・設問ごとの結果・報酬を返す
   */
  submitTest: async (chapterKey: string, input: SubmitGrammarTestRequest): Promise<SubmitGrammarTestResponse> =>
    submitGrammarTestResponseSchema.parse(await apiClient.post<unknown>(buildTestPath(chapterKey), input)),
}
