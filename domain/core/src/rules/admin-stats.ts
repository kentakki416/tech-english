import { ADMIN_QUESTION_REVIEW_MIN_ANSWERS } from "../const/admin-stats"

type QuestionChoiceCounts = { answerCount: number, choiceCounts: number[], correctChoiceIndex: number }

/**
 * admin が見直す設問の、紛らわしい選択肢を見つける。正解でないのに、正解と同じかそれ以上選ばれた選択肢の番号を返す。
 * その設問の期間内の解答が ADMIN_QUESTION_REVIEW_MIN_ANSWERS 件より少なければ空。1 度も選ばれていない選択肢は数えない
 */
export const findMisleadingChoiceIndexes = (input: QuestionChoiceCounts): number[] => {
  if (input.answerCount < ADMIN_QUESTION_REVIEW_MIN_ANSWERS) return []
  const correctCount = input.choiceCounts[input.correctChoiceIndex] ?? 0
  return input.choiceCounts.flatMap((count, index) => (index !== input.correctChoiceIndex && count > 0 && count >= correctCount ? [index] : []))
}

/**
 * admin が設問を見直すべきかを判定する。紛らわしい選択肢（findMisleadingChoiceIndexes）が 1 つ以上あれば true
 */
export const isQuestionNeedingReview = (input: QuestionChoiceCounts): boolean => findMisleadingChoiceIndexes(input).length > 0
