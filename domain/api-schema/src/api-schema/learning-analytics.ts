import { z } from "zod"

import { QUESTION_TYPES } from "@repo/domain"

// ========================================================
// GET /api/user/analytics - 詳しい分析（技術タグ別の正答率・読む速さの推移・間違えた設問）
// ========================================================

/**
 * 詳しい分析のレスポンススキーマ。can_see_detailed_analytics が false（Free）なら、ほかの項目は画面でぼかして見せる見本の決まった値で、本人の記録ではない
 */
export const getUserAnalyticsResponseSchema = z.object({
  /**
   * 今のプランで詳しい分析を見られるか（GET /api/user/plan の entitlements と同じ値）
   */
  can_see_detailed_analytics: z.boolean(),
  /**
   * 間違えたままの設問の全部の数
   */
  missed_question_count: z.number().int(),
  /**
   * 間違えたままの設問（最後に答えた回答が不正解の設問）を、その回答の提出の新しい順に先頭から（数は api が決める）。attempt_id と study_date はその最後の回答の挑戦
   */
  missed_questions: z.array(z.object({
    attempt_id: z.number().int(),
    /**
     * その問題が今公開中で、新しく挑戦できるか
     */
    is_passage_published: z.boolean(),
    passage_id: z.number().int(),
    passage_title: z.string(),
    /**
     * 設問文（英語）
     */
    prompt: z.string(),
    question_id: z.number().int(),
    question_type: z.enum(QUESTION_TYPES),
    study_date: z.string(),
  })),
  /**
   * 今週で終わる直近 12 週（月曜〜日曜）の読む速さを古い順に。words_per_minute は、その週に初めて提出した問題の語数の合計 × 60 ÷ かかった秒数の合計（設問を解く時間を含む）。
   * 初めて提出した問題の無い週は null
   */
  reading_speed_weeks: z.array(z.object({ end: z.string(), start: z.string(), words_per_minute: z.number().int().nullable() })),
  /**
   * 技術タグ（問題のソースに付いたタグ）ごとの回答の正答率を、設問の多い順に先頭から（数は api が決める）。設問が 0 問なら accuracy_percent は null
   */
  tag_accuracy: z.array(z.object({
    accuracy_percent: z.number().int().nullable(),
    correct_count: z.number().int(),
    question_count: z.number().int(),
    tag_id: z.number().int(),
    tag_name: z.string(),
  })),
  /**
   * tag_accuracy の中で正答率が一番低いタグ。設問のあるタグが 2 つ未満・すべて同率なら null
   */
  weakest_tag_id: z.number().int().nullable(),
})

export type GetUserAnalyticsResponse = z.infer<typeof getUserAnalyticsResponseSchema>
