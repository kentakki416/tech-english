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
   * 単語帳の 1 回分の復習のカード（最大 10 枚）を取得する。読み取りだけで何も書き込まない
   */
  getSession: async (): Promise<GetVocabularySessionResponse> => {
    const result = await apiClient.get("/api/vocabulary/session")
    return getVocabularySessionResponseSchema.parse(result.data)
  },
  /**
   * 単語帳のトップに出す数（復習するカード・覚えている途中・定着した単語・新しいカードの数）と、次に復習のカードが出る日を取得する
   */
  getSummary: async (): Promise<GetVocabularySummaryResponse> => {
    const result = await apiClient.get("/api/vocabulary/summary")
    return getVocabularySummaryResponseSchema.parse(result.data)
  },
  /**
   * 単語帳のカード 1 枚の答え（覚えていた・忘れた）を保存し、次に復習する日・段階・得た報酬を返す。client_review_id で冪等なので、失敗したら同じ値で送り直してよい
   */
  review: async (input: ReviewVocabularyCardRequest): Promise<ReviewVocabularyCardResponse> => {
    const result = await apiClient.post("/api/vocabulary/review", input)
    return reviewVocabularyCardResponseSchema.parse(result.data)
  },
}
