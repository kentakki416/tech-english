import "server-only"

import {
  type GetVocabularySessionResponse,
  getVocabularySessionResponseSchema,
  type GetVocabularySummaryResponse,
  getVocabularySummaryResponseSchema,
  type GetVocabularyWordsResponse,
  getVocabularyWordsResponseSchema,
  type ReviewVocabularyCardRequest,
  type ReviewVocabularyCardResponse,
  reviewVocabularyCardResponseSchema,
} from "@repo/api-schema"

import { apiClient } from "@/libs/api-client"

import { buildVocabularyWordsSearchParams, type VocabularyWordsQuery } from "./vocabulary-word-list"

export const vocabularyApi = {
  /**
   * 単語帳の 1 回分のカード（最大 VOCABULARY_SESSION_SIZE 枚。今日の復習 → 新しい単語の順）を api から取得する
   */
  getSession: async (): Promise<GetVocabularySessionResponse> => {
    const raw = await apiClient.get<unknown>("/api/vocabulary/session")
    return getVocabularySessionResponseSchema.parse(raw)
  },
  /**
   * 単語帳のトップに出す数（今日の復習・復習中・定着した単語・新しい単語の枚数と、次に復習が出る日）を api から取得する
   */
  getSummary: async (): Promise<GetVocabularySummaryResponse> => {
    const raw = await apiClient.get<unknown>("/api/vocabulary/summary")
    return getVocabularySummaryResponseSchema.parse(raw)
  },
  /**
   * 自分の単語のうち query の区分（q があればその文字で始まる見出し語）の 1 ページ分（見出し語の順に api の既定の語数）を、cursor より後から api で取得する
   */
  getWords: async (query: VocabularyWordsQuery): Promise<GetVocabularyWordsResponse> => {
    const raw = await apiClient.get<unknown>(`/api/vocabulary/words?${buildVocabularyWordsSearchParams(query)}`)
    return getVocabularyWordsResponseSchema.parse(raw)
  },
  /**
   * 単語帳のカード 1 枚の答え（input）を api に記録し、答えた後のカードの状態（段階・次に出る日）と報酬を返す。client_review_id で冪等なので、失敗したら同じ値で送り直してよい
   */
  review: async (input: ReviewVocabularyCardRequest): Promise<ReviewVocabularyCardResponse> => {
    const raw = await apiClient.post<unknown>("/api/vocabulary/review", input)
    return reviewVocabularyCardResponseSchema.parse(raw)
  },
}
