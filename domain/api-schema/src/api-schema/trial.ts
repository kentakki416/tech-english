import { z } from "zod"

import { MAX_QUESTIONS_PER_PASSAGE, MAX_SERIAL_ID, QUESTION_CHOICE_COUNT } from "@repo/domain"

import { inProgressAttemptSchema, resultQuestionSchema } from "./attempt"

// GET /api/trial/passage - ログインせずに試せる問題

/**
 * blocks の can_look_up は用語集の語句だけが true。glossary は語義設問の対象語句を除く
 */
export const getTrialPassageResponseSchema = inProgressAttemptSchema.pick({
  attribution: true,
  blocks: true,
  glossary: true,
  passage: true,
  questions: true,
})

export type GetTrialPassageResponse = z.infer<typeof getTrialPassageResponseSchema>

// POST /api/trial/passage/:id/grade - ログインせずに試した問題の採点

export const gradeTrialPassagePathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

/**
 * answers に無い設問は未回答として採点する
 */
export const gradeTrialPassageRequestSchema = z.object({
  answers: z
    .array(
      z.object({
        question_id: z.number().int().positive().max(MAX_SERIAL_ID),
        /**
         * null は未回答
         */
        selected_choice_index: z.number().int().min(0).max(QUESTION_CHOICE_COUNT - 1).nullable(),
      }),
    )
    .max(MAX_QUESTIONS_PER_PASSAGE),
})

/**
 * 根拠の範囲（evidence）は GET /api/trial/passage が返す本文のブロック・セグメントの添字
 */
export const trialResultQuestionSchema = resultQuestionSchema.omit({ is_answer_key_changed: true }).extend({
  /**
   * web と api は別々にデプロイされるので、evidence を返さない古い api の採点の結果は null（根拠を出さない）として読む
   */
  evidence: resultQuestionSchema.shape.evidence.default(null),
})

/**
 * 回答は保存しない
 */
export const gradeTrialPassageResponseSchema = z.object({
  correct_count: z.number().int(),
  question_count: z.number().int(),
  questions: z.array(trialResultQuestionSchema),
})

export type GradeTrialPassagePathParam = z.infer<typeof gradeTrialPassagePathParamSchema>
export type GradeTrialPassageRequest = z.infer<typeof gradeTrialPassageRequestSchema>
export type TrialResultQuestion = z.infer<typeof trialResultQuestionSchema>
export type GradeTrialPassageResponse = z.infer<typeof gradeTrialPassageResponseSchema>
