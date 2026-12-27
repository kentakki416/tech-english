import type {
  GetGrammarProgressResponse,
  GetGrammarSectionProgressResponse,
  GetGrammarTestProgressResponse,
  GrammarAnswerResponse,
  GrammarAnswerResultResponse,
  GrammarSectionCompletionStateResponse,
  GrammarTestResultItemResponse,
} from "@repo/api-schema"
import {
  type GrammarAnswer,
  type GrammarCatalogExercise,
  type GrammarSectionCompletion,
  resolveGrammarCorrectAnswers,
} from "@repo/domain"

import type { GrammarTestResultItem } from "../../lib/grammar-test"
import type { GrammarProgressView, GrammarSectionProgressView } from "../../service/grammar-progress-service"
import type { GrammarTestDetailView } from "../../service/grammar-test-service"

/**
 * 確認問題の答え（選択肢の番号・入れた語・並べた語）を、形式ごとの API のレスポンスの形にする
 */
export const convertGrammarAnswerToResponse = (answer: GrammarAnswer): GrammarAnswerResponse => {
  switch (answer.type) {
  case "choice":
    return { choice_index: answer.choiceIndex, type: "choice" }
  case "fill_blank":
    return { text: answer.text, type: "fill_blank" }
  case "reorder":
    return { tokens: [...answer.tokens], type: "reorder" }
  }
}

/**
 * リクエストの確認問題の答えを、形式ごとの GrammarAnswer に詰め替える
 */
export const convertGrammarAnswerFromRequest = (answer: GrammarAnswerResponse): GrammarAnswer => {
  switch (answer.type) {
  case "choice":
    return { choiceIndex: answer.choice_index, type: "choice" }
  case "fill_blank":
    return { text: answer.text, type: "fill_blank" }
  case "reorder":
    return { tokens: [...answer.tokens], type: "reorder" }
  }
}

/**
 * 確認問題の答えと採点の結果を API のレスポンスの形にする。正しい答え・ほかの答え方・解説・よくある間違いは今の中身と答えから作り、
 * is_correct は渡された答えた時点の正誤にする
 */
export const convertGrammarAnswerResultToResponse = ({
  answer,
  exercise,
  isCorrect,
}: {
  answer: GrammarAnswer
  exercise: GrammarCatalogExercise
  isCorrect: boolean
}): GrammarAnswerResultResponse => {
  const { correctAnswer, otherAnswers } = resolveGrammarCorrectAnswers({ answer, exercise, isCorrect })
  return {
    correct_answer: convertGrammarAnswerToResponse(correctAnswer),
    explanation_ja: exercise.explanationJa,
    is_correct: isCorrect,
    mistake_ja: exercise.mistakeJa,
    other_answers: otherAnswers.map(convertGrammarAnswerToResponse),
  }
}

/**
 * 節を完了できるかと、まだ答えていない・正解し直す確認問題のキーを API のレスポンスの形にする
 */
export const convertGrammarCompletionToResponse = (completion: GrammarSectionCompletion): GrammarSectionCompletionStateResponse => ({
  can_complete: completion.canComplete,
  retry_exercise_keys: completion.retryExerciseKeys,
  unanswered_exercise_keys: completion.unansweredExerciseKeys,
})

/**
 * 文法の節の進み（答えた確認問題ごとの答えた回数・最初の正誤・最後の答えと採点の結果、完了した日時と完了できるか）を API のレスポンスの形にする
 */
export const convertGrammarSectionProgressToResponse = (view: GrammarSectionProgressView): GetGrammarSectionProgressResponse => ({
  completed_at: view.completedAt?.toISOString() ?? null,
  completion: convertGrammarCompletionToResponse(view.completion),
  exercises: view.exercises.map((item) => ({
    answer_count: item.answerCount,
    exercise_key: item.exercise.key,
    first_is_correct: item.firstIsCorrect,
    last_answer: convertGrammarAnswerToResponse(item.lastAnswer),
    last_result: convertGrammarAnswerResultToResponse({ answer: item.lastAnswer, exercise: item.exercise, isCorrect: item.lastIsCorrect }),
  })),
  section_key: view.sectionKey,
})

/**
 * 文法の進みの一覧（節ごとの正解の数と完了した日時、章末テストごとの最高点・合格・提出の回数、鍵のかかる章）を API のレスポンスの形にする
 */
export const convertGrammarProgressToResponse = (view: GrammarProgressView): GetGrammarProgressResponse => ({
  locked_chapter_keys: view.lockedChapterKeys,
  sections: view.sections.map((section) => ({
    completed_at: section.completedAt?.toISOString() ?? null,
    correct_count: section.correctCount,
    exercise_count: section.exerciseCount,
    section_key: section.sectionKey,
  })),
  tests: view.tests.map((test) => ({
    best_correct_count: test.bestCorrectCount,
    chapter_key: test.chapterKey,
    completed_at: test.completedAt?.toISOString() ?? null,
    exercise_count: test.exerciseCount,
    is_passed: test.isPassed,
    submission_count: test.submissionCount,
  })),
})

/**
 * 章末テストの 1 問の答えと採点の結果を API のレスポンスの形にする
 */
export const convertGrammarTestResultItemToResponse = (item: GrammarTestResultItem): GrammarTestResultItemResponse => ({
  answer: convertGrammarAnswerToResponse(item.answer),
  exercise_key: item.exercise.key,
  result: convertGrammarAnswerResultToResponse(item),
})

/**
 * 章末テストの成績（最高点・合格したか・提出の回数）と、最後の提出の結果（無ければ null）を API のレスポンスの形にする
 */
export const convertGrammarTestDetailToResponse = (view: GrammarTestDetailView): GetGrammarTestProgressResponse => ({
  best_correct_count: view.bestCorrectCount,
  chapter_key: view.chapterKey,
  exercise_count: view.exerciseCount,
  is_passed: view.isPassed,
  last_submission: view.lastSubmission === null
    ? null
    : {
      correct_count: view.lastSubmission.correctCount,
      exercise_count: view.lastSubmission.exerciseCount,
      is_passed: view.lastSubmission.isPassed,
      results: view.lastSubmission.items.map(convertGrammarTestResultItemToResponse),
      submitted_at: view.lastSubmission.submittedAt.toISOString(),
    },
  submission_count: view.submissionCount,
})
