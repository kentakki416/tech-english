import { z } from "zod"

import {
  GRAMMAR_ANSWER_TEXT_MAX_LENGTH,
  GRAMMAR_ANSWER_TOKEN_MAX_COUNT,
  GRAMMAR_ANSWER_TOKEN_MAX_LENGTH,
  GRAMMAR_CHAPTER_KEY_PATTERN,
  GRAMMAR_KEY_MAX_LENGTH,
  GRAMMAR_SECTION_KEY_PATTERN,
} from "@repo/domain"

import { learningActivityRewardsSchema } from "./learning-activity"

export { GRAMMAR_ANSWER_JAPANESE_CHARACTER_PATTERN } from "@repo/domain"

// ========================================================
// 共通: 文法の確認問題の答えと結果
// ========================================================

const grammarSectionKeySchema = z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_SECTION_KEY_PATTERN)

const grammarChapterKeySchema = z.string().max(GRAMMAR_KEY_MAX_LENGTH).regex(GRAMMAR_CHAPTER_KEY_PATTERN)

/**
 * 1 問の答え。4 択の choice_index は教材の元の番号（表示の並べ替えは web が行う）。
 * 穴埋めの NUL 文字は jsonb に入らない（INSERT が落ちる）ので、受け付けない。
 * 日本語の文字を含む穴埋めは受け付ける（400 にすると、日本語の文字を止める前の web から送った答えが記録されなくなる）
 */
export const grammarAnswerSchema = z.discriminatedUnion("type", [
  z.object({ choice_index: z.number().int(), type: z.literal("choice") }),
  z.object({
    text: z.string().max(GRAMMAR_ANSWER_TEXT_MAX_LENGTH).refine((text) => !text.includes("\u0000"), "text must not contain NUL"),
    type: z.literal("fill_blank"),
  }),
  z.object({
    tokens: z.array(z.string().max(GRAMMAR_ANSWER_TOKEN_MAX_LENGTH)).min(1).max(GRAMMAR_ANSWER_TOKEN_MAX_COUNT),
    type: z.literal("reorder"),
  }),
])

/**
 * 答えた設問の結果。正しい答え・ほかの答え方・解説・よくある間違いは答えた後にだけ返す。
 * correct_answer は、別解で正解した答えなら合った候補、それ以外は最初の候補。other_answers は残りの候補を教材の順に（選択は空）
 */
export const grammarAnswerResultSchema = z.object({
  correct_answer: grammarAnswerSchema,
  explanation_ja: z.string(),
  is_correct: z.boolean(),
  mistake_ja: z.string(),
  other_answers: z.array(grammarAnswerSchema).default([]),
})

/**
 * 節を完了できるか。retry_exercise_keys は 1 回目に間違えて、まだ解き直していない設問
 */
export const grammarSectionCompletionStateSchema = z.object({
  can_complete: z.boolean(),
  retry_exercise_keys: z.array(z.string()),
  unanswered_exercise_keys: z.array(z.string()),
})

/**
 * 章末テストの 1 問の答えと結果。正誤は採点の時点で固定した値
 */
export const grammarTestResultItemSchema = z.object({
  answer: grammarAnswerSchema,
  exercise_key: z.string(),
  result: grammarAnswerResultSchema,
})

// ========================================================
// GET /api/grammar-progress - 自分の文法の進み
// ========================================================

/**
 * 自分の文法の進みのレスポンススキーマ。sections は始めた節（行のある節）のうち今の中身に見えるものを section_key の昇順に、
 * tests は章末テストを採点した章、locked_chapter_keys は今のプランでは確認問題と章末テストに鍵がかかる章（解説は読める）を目次の順に
 */
export const getGrammarProgressResponseSchema = z.object({
  locked_chapter_keys: z.array(z.string()),
  sections: z.array(
    z.object({
      completed_at: z.string().nullable(),
      correct_count: z.number().int().nullable(),
      exercise_count: z.number().int(),
      section_key: z.string(),
    }),
  ),
  tests: z.array(
    z.object({
      best_correct_count: z.number().int().nullable(),
      chapter_key: z.string(),
      completed_at: z.string().nullable(),
      exercise_count: z.number().int(),
      is_passed: z.boolean(),
      submission_count: z.number().int(),
    }),
  ),
})

// ========================================================
// GET /api/grammar-progress/sections/:section_key - 節の自分の状態
// ========================================================

/**
 * 節の自分の状態のパスパラメータスキーマ
 */
export const getGrammarSectionProgressPathParamSchema = z.object({ section_key: grammarSectionKeySchema })

/**
 * 節の自分の状態のレスポンススキーマ。exercises は答えた設問だけを今の中身の設問の順に
 */
export const getGrammarSectionProgressResponseSchema = z.object({
  completed_at: z.string().nullable(),
  completion: grammarSectionCompletionStateSchema,
  exercises: z.array(
    z.object({
      answer_count: z.number().int(),
      exercise_key: z.string(),
      first_is_correct: z.boolean(),
      last_answer: grammarAnswerSchema,
      last_result: grammarAnswerResultSchema,
    }),
  ),
  section_key: z.string(),
})

// ========================================================
// POST /api/grammar-progress/sections/:section_key/answers - 1 問の答え
// ========================================================

/**
 * 1 問の答えのパスパラメータスキーマ
 */
export const answerGrammarExercisePathParamSchema = z.object({ section_key: grammarSectionKeySchema })

/**
 * 1 問の答えのリクエストスキーマ。active_seconds は上限を超えてもサーバーが切り詰めるので 400 にしない
 */
export const answerGrammarExerciseRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  answer: grammarAnswerSchema,
  client_activity_id: z.string().uuid(),
  exercise_key: z.string().min(1).max(GRAMMAR_KEY_MAX_LENGTH),
})

/**
 * 1 問の答えのレスポンススキーマ。報酬（XP・連続日数）は載せない（確認問題の回答中に XP を出さない）
 */
export const answerGrammarExerciseResponseSchema = z.object({
  completion: grammarSectionCompletionStateSchema,
  result: grammarAnswerResultSchema,
})

// ========================================================
// POST /api/grammar-progress/sections/:section_key/complete - 節の完了
// ========================================================

/**
 * 節の完了のパスパラメータスキーマ
 */
export const completeGrammarSectionPathParamSchema = z.object({ section_key: grammarSectionKeySchema })

/**
 * 節の完了のリクエストスキーマ。active_seconds は上限を超えてもサーバーが切り詰めるので 400 にしない
 */
export const completeGrammarSectionRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  client_activity_id: z.string().uuid(),
})

/**
 * 節の完了のレスポンススキーマ。完了済みの節をもう一度完了すると is_first_completion が false で XP は 0
 */
export const completeGrammarSectionResponseSchema = z.object({
  is_first_completion: z.boolean(),
  rewards: learningActivityRewardsSchema,
})

// ========================================================
// GET /api/grammar-progress/tests/:chapter_key - 章末テストの自分の状態
// ========================================================

/**
 * 章末テストの自分の状態のパスパラメータスキーマ
 */
export const getGrammarTestProgressPathParamSchema = z.object({ chapter_key: grammarChapterKeySchema })

/**
 * 章末テストの自分の状態のレスポンススキーマ。採点が無ければ best_correct_count は null で、exercise_count は今の問題の数。
 * is_passed は最高点の合格。last_submission の exercise_count・is_passed はその採点の時点の問題の数と合格で、
 * results は今の中身にある設問だけを中身の順に
 */
export const getGrammarTestProgressResponseSchema = z.object({
  best_correct_count: z.number().int().nullable(),
  chapter_key: z.string(),
  exercise_count: z.number().int(),
  is_passed: z.boolean(),
  last_submission: z
    .object({
      correct_count: z.number().int(),
      exercise_count: z.number().int(),
      is_passed: z.boolean(),
      results: z.array(grammarTestResultItemSchema),
      submitted_at: z.string(),
    })
    .nullable(),
  submission_count: z.number().int(),
})

// ========================================================
// POST /api/grammar-progress/tests/:chapter_key - 章末テストの採点
// ========================================================

/**
 * 章末テストの採点のパスパラメータスキーマ
 */
export const submitGrammarTestPathParamSchema = z.object({ chapter_key: grammarChapterKeySchema })

/**
 * 章末テストの採点のリクエストスキーマ。active_seconds は上限を超えてもサーバーが切り詰めるので 400 にしない。
 * answers の上限 30 は大きすぎる body を早く止めるためで、中身の設問とそろうかは api が確かめる（章末テストは 8〜10 問）
 */
export const submitGrammarTestRequestSchema = z.object({
  active_seconds: z.number().int().min(0),
  answers: z
    .array(z.object({ answer: grammarAnswerSchema, exercise_key: z.string().min(1).max(GRAMMAR_KEY_MAX_LENGTH) }))
    .min(1)
    .max(30),
  client_activity_id: z.string().uuid(),
})

/**
 * 章末テストの採点のレスポンススキーマ。is_passed はこの採点の合格、best_correct_count と is_best_passed はこの採点を含めた最高点とその合格
 * （受け直して下回っても、最高点で合格していれば合格の印は残る）
 */
export const submitGrammarTestResponseSchema = z.object({
  best_correct_count: z.number().int(),
  correct_count: z.number().int(),
  exercise_count: z.number().int(),
  is_best_passed: z.boolean(),
  is_first_submission: z.boolean(),
  is_passed: z.boolean(),
  results: z.array(grammarTestResultItemSchema),
  rewards: learningActivityRewardsSchema,
})

export type GrammarAnswerResponse = z.infer<typeof grammarAnswerSchema>
export type GrammarAnswerResultResponse = z.infer<typeof grammarAnswerResultSchema>
export type GrammarSectionCompletionStateResponse = z.infer<typeof grammarSectionCompletionStateSchema>
export type GetGrammarProgressResponse = z.infer<typeof getGrammarProgressResponseSchema>
export type GetGrammarSectionProgressPathParam = z.infer<typeof getGrammarSectionProgressPathParamSchema>
export type GetGrammarSectionProgressResponse = z.infer<typeof getGrammarSectionProgressResponseSchema>
export type AnswerGrammarExercisePathParam = z.infer<typeof answerGrammarExercisePathParamSchema>
export type AnswerGrammarExerciseRequest = z.infer<typeof answerGrammarExerciseRequestSchema>
export type AnswerGrammarExerciseResponse = z.infer<typeof answerGrammarExerciseResponseSchema>
export type CompleteGrammarSectionPathParam = z.infer<typeof completeGrammarSectionPathParamSchema>
export type CompleteGrammarSectionRequest = z.infer<typeof completeGrammarSectionRequestSchema>
export type CompleteGrammarSectionResponse = z.infer<typeof completeGrammarSectionResponseSchema>
export type GrammarTestResultItemResponse = z.infer<typeof grammarTestResultItemSchema>
export type GetGrammarTestProgressPathParam = z.infer<typeof getGrammarTestProgressPathParamSchema>
export type GetGrammarTestProgressResponse = z.infer<typeof getGrammarTestProgressResponseSchema>
export type SubmitGrammarTestPathParam = z.infer<typeof submitGrammarTestPathParamSchema>
export type SubmitGrammarTestRequest = z.infer<typeof submitGrammarTestRequestSchema>
export type SubmitGrammarTestResponse = z.infer<typeof submitGrammarTestResponseSchema>
