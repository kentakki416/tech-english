import type { GetTrialPassageResponse, GradeTrialPassageResponse, TrialResultQuestion } from "@repo/api-schema"

import type { TrialGradingView, TrialPassageView, TrialResultQuestionView } from "../../service/trial-service"
import {
  convertAttemptPassageToResponse,
  convertBlockToResponse,
  convertEvidenceToResponse,
  convertGlossaryEntryToResponse,
  convertQuestionToResponse,
} from "../attempt/mapper"
import { convertAttributionToResponse } from "../passage/mapper"

/**
 * ログインせずに試せる問題（出典・本文・用語集・問題の概要・正解を除いた設問）を API のレスポンスの形にする
 */
export const convertTrialPassageToResponse = (view: TrialPassageView): GetTrialPassageResponse => ({
  attribution: convertAttributionToResponse(view.attribution),
  blocks: view.blocks.map(convertBlockToResponse),
  glossary: view.glossary.map(convertGlossaryEntryToResponse),
  passage: convertAttemptPassageToResponse(view.passage),
  questions: view.questions.map(convertQuestionToResponse),
})

/**
 * 試した問題の設問 1 つの採点の結果（設問・正解・解説・本文の根拠・送った回答・正誤）を API のレスポンスの形にする
 */
const convertTrialResultQuestionToResponse = (question: TrialResultQuestionView): TrialResultQuestion => ({
  ...convertQuestionToResponse(question),
  correct_choice_index: question.correctChoiceIndex,
  evidence: convertEvidenceToResponse(question.evidence),
  explanation_ja: question.explanationJa,
  is_correct: question.isCorrect,
  selected_choice_index: question.selectedChoiceIndex,
})

/**
 * 試した問題の採点の結果（正解の数・設問の数・設問ごとの結果）を API のレスポンスの形にする
 */
export const convertTrialGradingToResponse = (view: TrialGradingView): GradeTrialPassageResponse => ({
  correct_count: view.correctCount,
  question_count: view.questionCount,
  questions: view.questions.map(convertTrialResultQuestionToResponse),
})
