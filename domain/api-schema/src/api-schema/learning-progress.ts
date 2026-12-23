import { z } from "zod"

import { PATH_TILE_STATES } from "@repo/domain"

import { passageDifficultySchema } from "./passage"

// ========================================================
// GET /api/user/progress - XP の推移・4 機能の到達度・学習パスの見通し
// ========================================================

/**
 * 読解の正答率。設問が 0 問なら accuracy_percent は null（四捨五入した整数 %）
 */
const readingAccuracySchema = z.object({
  accuracy_percent: z.number().int().nullable(),
  correct_count: z.number().int(),
  /**
   * 解いた問題の数（同じ問題を 2 回解いても 1）
   */
  passage_count: z.number().int(),
  question_count: z.number().int(),
})

/**
 * 進捗の XP の推移・4 機能の到達度・学習パスの見通しのレスポンススキーマ。today と週はユーザーのタイムゾーンで決める
 */
export const getUserProgressResponseSchema = z.object({
  /**
   * 予定（学ぶ曜日と 1 日の分数）で学んだときの学習パスの見通し。明日から予定した日ごとに 1 日の分数ずつ、残りのマスの目安の時間を進める。予定が無ければ null
   */
  forecast: z
    .object({
      daily_minutes: z.number().int(),
      /**
       * 見通しで飛ばした、今のプランでは進めない（鍵の）終えていないユニットの数
       */
      locked_unit_count: z.number().int(),
      target_date: z.string().nullable(),
      /**
       * 目標日までに終わる見込みのユニットのうち、一番先のものの番号。目標日が無い・目標日までに終わるユニットが無ければ null
       */
      target_unit_number: z.number().int().nullable(),
      /**
       * まだ終えていない、鍵の無いユニットが終わる見込みの日（YYYY-MM-DD）。定義の順
       */
      units: z.array(z.object({ completion_date: z.string(), title: z.string(), unit_number: z.number().int() })),
    })
    .nullable(),
  mastery: z.object({
    /**
     * 完了した章は、全部の節を完了して章末テストを採点した章（合格は問わない）
     */
    grammar: z.object({ chapter_count: z.number().int(), completed_chapter_count: z.number().int() }),
    path: z.object({
      completed_unit_count: z.number().int(),
      /**
       * 現在地のマスのあるユニットの番号（1 から）。パスを終えた・進めるマスが無ければ null
       */
      current_unit_number: z.number().int().nullable(),
      /**
       * マスを 1 つでも埋めたか
       */
      has_started: z.boolean(),
      /**
       * ユニットごとの状態（定義の順）。マスの状態と同じ名前で、全部のマスを終えたら completed、現在地があれば current、鍵のマスがあれば locked、取り残しがあれば stranded
       */
      unit_states: z.array(z.enum(PATH_TILE_STATES)),
    }),
    /**
     * 提出した挑戦の累計。by_difficulty は難易度の順に 1〜3 を全部（解いていない難易度も 0 で含める）
     */
    reading: readingAccuracySchema.extend({
      by_difficulty: z.array(readingAccuracySchema.extend({ difficulty: passageDifficultySchema })),
    }),
    /**
     * mastered_count は単語帳の最後の段階まで進んだカードの数（GET /api/vocabulary/words の status=mastered で返る単語の数と同じ）
     */
    vocabulary: z.object({ mastered_count: z.number().int() }),
  }),
  today: z.string(),
  /**
   * 今週で終わる直近 12 週（月曜〜日曜）の XP を古い順に
   */
  xp_weeks: z.array(z.object({ end: z.string(), start: z.string(), xp: z.number().int() })),
})

export type GetUserProgressResponse = z.infer<typeof getUserProgressResponseSchema>
