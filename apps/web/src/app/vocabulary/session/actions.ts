"use server"

import {
  type LearningActivityRewards,
  type ReviewVocabularyCardLimitErrorDetail,
  type ReviewVocabularyCardRequest,
  reviewVocabularyCardRequestSchema,
} from "@repo/api-schema"

import { findReviewLimitDetail } from "@/features/vocabulary/vocabulary-limit"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"
import { ApiClientError } from "@/libs/api-client"

/**
 * 保存できたかだけを返す。saved のときは答えた後の段階と次に出す日、この答えの報酬。limit_reached のときは当たった Free の上限（api の 403 の details[0]）
 */
export type ReviewVocabularyCardActionResult =
  | { dueDate: string | null, rewards: LearningActivityRewards, stage: number, status: "saved" }
  | { limitDetail: ReviewVocabularyCardLimitErrorDetail, status: "limit_reached" }
  | { status: "failed" }

/**
 * 単語帳のカード 1 枚の答えを api に保存し、答えた後の段階・次に出す日・報酬を返す。
 * Free の単語帳の上限に当たったときは limit_reached、入力が不正なとき・api がほかの理由で失敗したときは failed
 */
export const reviewVocabularyCardAction = async (input: ReviewVocabularyCardRequest): Promise<ReviewVocabularyCardActionResult> => {
  const parsed = reviewVocabularyCardRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "failed" }
  try {
    const reviewedCard = await vocabularyApi.review(parsed.data)
    /**
     * revalidatePath は呼ばない（1 枚ごとに 1 回分の画面を描き直さないため。単語帳のトップとホームは cookie を読む動的な画面なので、開き直せば新しい数になる）
     */
    return { dueDate: reviewedCard.due_date, rewards: reviewedCard.rewards, stage: reviewedCard.stage, status: "saved" }
  } catch (error) {
    const limitDetail = error instanceof ApiClientError && error.status === 403 ? findReviewLimitDetail(error.body) : null
    return limitDetail ? { limitDetail, status: "limit_reached" } : { status: "failed" }
  }
}
