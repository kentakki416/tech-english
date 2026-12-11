import { QUESTION_TYPES } from "../const/question"
import type { QuestionType } from "../types/question"

/**
 * 文字列が設問の種類（QUESTION_TYPES）のどれかかを判定し、QuestionType に絞り込む
 */
export const isQuestionType = (value: string): value is QuestionType =>
  (QUESTION_TYPES as readonly string[]).includes(value)
