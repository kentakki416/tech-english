import type {
  GetGrammarProgressResponse,
  GetGrammarSectionProgressResponse,
  GetGrammarTestProgressResponse,
  GrammarAnswerResponse,
  GrammarAnswerResultResponse,
  GrammarSectionCompletionStateResponse,
  GrammarTestResultItemResponse,
} from "@repo/api-schema"
import { findGrammarCorrectAnswer, type GrammarAnswer, type GrammarSectionCompletion } from "@repo/domain"
import type { GrammarCatalogExercise } from "@repo/grammar-content"

import type { GrammarTestResultItem } from "../../lib/grammar-test"
import type { GrammarProgressView, GrammarSectionProgressView } from "../../service/grammar-progress-service"
import type { GrammarTestDetailView } from "../../service/grammar-test-service"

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
 * 正しい答え・解説・よくある間違いは今の中身から作る（is_correct は答えた時点の正誤を渡す）
 */
export const convertGrammarAnswerResultToResponse = (exercise: GrammarCatalogExercise, isCorrect: boolean): GrammarAnswerResultResponse => ({
  correct_answer: convertGrammarAnswerToResponse(findGrammarCorrectAnswer(exercise)),
  explanation_ja: exercise.explanationJa,
  is_correct: isCorrect,
  mistake_ja: exercise.mistakeJa,
})

export const convertGrammarCompletionToResponse = (completion: GrammarSectionCompletion): GrammarSectionCompletionStateResponse => ({
  can_complete: completion.canComplete,
  retry_exercise_keys: completion.retryExerciseKeys,
  unanswered_exercise_keys: completion.unansweredExerciseKeys,
})

export const convertGrammarSectionProgressToResponse = (view: GrammarSectionProgressView): GetGrammarSectionProgressResponse => ({
  completed_at: view.completedAt?.toISOString() ?? null,
  completion: convertGrammarCompletionToResponse(view.completion),
  exercises: view.exercises.map((item) => ({
    answer_count: item.answerCount,
    exercise_key: item.exercise.key,
    first_is_correct: item.firstIsCorrect,
    last_answer: convertGrammarAnswerToResponse(item.lastAnswer),
    last_result: convertGrammarAnswerResultToResponse(item.exercise, item.lastIsCorrect),
  })),
  section_key: view.sectionKey,
})

export const convertGrammarProgressToResponse = (view: GrammarProgressView): GetGrammarProgressResponse => ({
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

export const convertGrammarTestResultItemToResponse = (item: GrammarTestResultItem): GrammarTestResultItemResponse => ({
  answer: convertGrammarAnswerToResponse(item.answer),
  exercise_key: item.exercise.key,
  result: convertGrammarAnswerResultToResponse(item.exercise, item.isCorrect),
})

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
