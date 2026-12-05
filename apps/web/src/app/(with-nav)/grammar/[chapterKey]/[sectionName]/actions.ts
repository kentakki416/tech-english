"use server"

import {
  type AnswerGrammarExerciseRequest,
  answerGrammarExerciseRequestSchema,
  type CompleteGrammarSectionRequest,
  completeGrammarSectionRequestSchema,
  type GrammarAnswerResultResponse,
  type GrammarSectionCompletionStateResponse,
  type LearningActivityRewards,
} from "@repo/api-schema"

import { grammarProgressApi } from "@/features/grammar/grammar-progress.api"
import { ApiClientError } from "@/libs/api-client"

export type AnswerGrammarExerciseActionResult =
  | { completion: GrammarSectionCompletionStateResponse, result: GrammarAnswerResultResponse, status: "answered" }
  | { status: "failed" }

/**
 * not_ready は完了の条件がそろっていない（別のタブで記録がずれた）とき
 */
export type CompleteGrammarSectionActionResult =
  | { isFirstCompletion: boolean, rewards: LearningActivityRewards, status: "completed" }
  | { status: "failed" }
  | { status: "not_ready" }

export const answerGrammarExerciseAction = async (
  sectionKey: string,
  input: AnswerGrammarExerciseRequest,
): Promise<AnswerGrammarExerciseActionResult> => {
  const parsed = answerGrammarExerciseRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "failed" }
  try {
    const response = await grammarProgressApi.answer(sectionKey, parsed.data)
    return { completion: response.completion, result: response.result, status: "answered" }
  } catch {
    return { status: "failed" }
  }
}

/**
 * revalidatePath は呼ばない。節のページのキャッシュした取得（中身）まで捨て、完了のたびに IP で数える公開の取得が走るため。
 * 目次の完了の印は、Client が router.refresh() で描き直す（データキャッシュを使ったまま Server Component を描き直す）
 */
export const completeGrammarSectionAction = async (
  sectionKey: string,
  input: CompleteGrammarSectionRequest,
): Promise<CompleteGrammarSectionActionResult> => {
  const parsed = completeGrammarSectionRequestSchema.safeParse(input)
  if (!parsed.success) return { status: "failed" }
  try {
    const response = await grammarProgressApi.complete(sectionKey, parsed.data)
    return { isFirstCompletion: response.is_first_completion, rewards: response.rewards, status: "completed" }
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 409) return { status: "not_ready" }
    return { status: "failed" }
  }
}
