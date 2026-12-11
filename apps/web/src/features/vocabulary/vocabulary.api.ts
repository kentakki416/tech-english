import "server-only"

import {
  type GetVocabularySessionResponse,
  getVocabularySessionResponseSchema,
  type GetVocabularySummaryResponse,
  getVocabularySummaryResponseSchema,
  type ReviewVocabularyCardRequest,
  type ReviewVocabularyCardResponse,
  reviewVocabularyCardResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

export const vocabularyApi = {
  /**
   * 単語帳の 1 回分のカード（最大 10 枚。今日の復習 → 新しい単語の順）を api から取得する
   */
  getSession: async (): Promise<GetVocabularySessionResponse> => {
    const raw = await apiClient.get<unknown>("/api/vocabulary/session")
    return getVocabularySessionResponseSchema.parse(raw)
  },
  /**
   * 単語帳のトップに出す数（今日の復習・覚えている途中・覚えた・新しい単語の枚数と、次に復習が出る日）を api から取得する
   */
  getSummary: async (): Promise<GetVocabularySummaryResponse> => {
    const raw = await apiClient.get<unknown>("/api/vocabulary/summary")
    return getVocabularySummaryResponseSchema.parse(raw)
  },
  /**
   * 単語帳のカード 1 枚の答え（input）を api に記録し、答えた後のカードの状態（段階・次に出る日）と報酬を返す。client_review_id で冪等なので、失敗したら同じ値で送り直してよい
   */
  review: async (input: ReviewVocabularyCardRequest): Promise<ReviewVocabularyCardResponse> => {
    const raw = await apiClient.post<unknown>("/api/vocabulary/review", input)
    return reviewVocabularyCardResponseSchema.parse(raw)
  },
}
