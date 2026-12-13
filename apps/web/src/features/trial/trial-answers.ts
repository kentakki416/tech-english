import type { AttemptQuestion, GradeTrialPassageRequest } from "@repo/api-schema"

/**
 * 設問 ID → 選んだ選択肢の添字
 */
export type TrialAnswers = Record<number, number>

/**
 * 選択肢をまだ選んでいない設問の数を返す
 */
export const countUnansweredTrialQuestions = (questions: Pick<AttemptQuestion, "id">[], answers: TrialAnswers): number =>
  questions.filter((question) => answers[question.id] === undefined).length

/**
 * 選んだ選択肢を、採点の API に送る回答（設問の順。選んでいない設問は null）にする
 */
export const buildTrialGradeRequest = (questions: Pick<AttemptQuestion, "id">[], answers: TrialAnswers): GradeTrialPassageRequest => ({
  answers: questions.map((question) => ({ question_id: question.id, selected_choice_index: answers[question.id] ?? null })),
})
