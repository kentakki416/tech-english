import type { AttemptQuestion, GradeTrialPassageRequest } from "@repo/api-schema"

/**
 * 設問 ID → 選んだ選択肢の添字
 */
export type TrialAnswers = Record<number, number>

/**
 * すべての設問に選択肢を選んだかを返す
 */
export const isEveryTrialQuestionAnswered = (questions: Pick<AttemptQuestion, "id">[], answers: TrialAnswers): boolean =>
  questions.every((question) => answers[question.id] !== undefined)

/**
 * 選んだ選択肢を、採点の API に送る回答（設問の順。選んでいない設問は null）にする
 */
export const buildTrialGradeRequest = (questions: Pick<AttemptQuestion, "id">[], answers: TrialAnswers): GradeTrialPassageRequest => ({
  answers: questions.map((question) => ({ question_id: question.id, selected_choice_index: answers[question.id] ?? null })),
})
