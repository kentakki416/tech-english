import { z } from "zod"

import { GOAL_METRICS, GOAL_TEXT_MAX_LENGTH, STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "@repo/domain"

export { DEFAULT_STUDY_DAILY_MINUTES, STUDY_DAILY_MINUTES, STUDY_WEEKDAYS } from "@repo/domain"

// ========================================================
// 共通: 目標
// ========================================================

/**
 * 1 週間の分数（週の目標値の上限）
 */
const MINUTES_PER_WEEK = 7 * 24 * 60

const STUDY_DAILY_MINUTES_VALUES: readonly number[] = STUDY_DAILY_MINUTES

/**
 * 1 日の目安の分数（STUDY_DAILY_MINUTES のどれか）。出力の型を選択肢の値に絞る
 */
const studyDailyMinutesSchema = z
  .number()
  .int()
  .refine((value): value is (typeof STUDY_DAILY_MINUTES)[number] => STUDY_DAILY_MINUTES_VALUES.includes(value), {
    message: "1 日の分数は選択肢から選んでください",
  })

/**
 * 学ぶ曜日（mon〜sun）
 */
const studyWeekdaySchema = z.enum(STUDY_WEEKDAYS)

/**
 * 学習の予定
 */
const studyScheduleSchema = z.object({
  daily_minutes: studyDailyMinutesSchema,
  /**
   * 月曜からの順
   */
  weekdays: z.array(studyWeekdaySchema),
})

/**
 * 目標（どの項目も空は null）
 */
const goalSchema = z.object({
  goal_text: z.string().nullable(),
  study_schedule: studyScheduleSchema.nullable(),
  target_date: z.string().nullable(),
  /**
   * 予定から出す週の目標（minutes。予定の曜日の数 × 1 日の分数）。予定が無ければ null。予定を知らない mobile のために返す
   */
  weekly_metric: z.enum(GOAL_METRICS).nullable(),
  weekly_target: z.number().int().nullable(),
})

// ========================================================
// GET /api/user/goal - 目標の取得
// ========================================================

/**
 * 目標取得のレスポンススキーマ。未設定なら goal は null
 */
export const getUserGoalResponseSchema = z.object({
  goal: goalSchema.nullable(),
})

export type GetUserGoalResponse = z.infer<typeof getUserGoalResponseSchema>

// ========================================================
// PUT /api/user/goal - 目標の保存（upsert）
// ========================================================

/**
 * 目標保存のリクエストスキーマ。部分更新はしない（空にする項目は null を送る）。
 * 予定は study_schedule か、予定を知らない画面の週の目標（weekly_metric と weekly_target）のどちらか一方で送る
 */
export const updateUserGoalRequestSchema = z
  .object({
    /**
     * 空文字・空白だけは送らない（クライアントが null に変える）。前後の空白は除いて保存する。
     * 長さは JS の length（UTF-16 単位）で数えるので、DB の varchar（文字数）より厳しい
     */
    goal_text: z.string().trim().min(1).max(GOAL_TEXT_MAX_LENGTH).nullable(),
    /**
     * 並びは問わない（api が月曜からの順に並べて保存する）
     */
    study_schedule: z
      .object({
        daily_minutes: studyDailyMinutesSchema,
        weekdays: z
          .array(studyWeekdaySchema)
          .min(1)
          .refine((weekdays) => new Set(weekdays).size === weekdays.length, { message: "同じ曜日を 2 回選ばないでください" }),
      })
      .nullable()
      .optional(),
    /**
     * YYYY-MM-DD。過去の日付も受け付ける（マイページの残り日数が負になる）
     */
    target_date: z.string().date().nullable(),
    /**
     * api が予定に直して保存する
     */
    weekly_metric: z.enum(GOAL_METRICS).nullable().optional(),
    /**
     * 1 以上。上限は 1 週間の分数
     */
    weekly_target: z.number().int().min(1).max(MINUTES_PER_WEEK).nullable().optional(),
  })
  .superRefine((value, context) => {
    const hasWeeklyGoal = value.weekly_metric !== undefined || value.weekly_target !== undefined
    if (value.study_schedule !== undefined) {
      if (hasWeeklyGoal) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "予定と週の目標は一緒に送れません", path: ["study_schedule"] })
      }
      return
    }
    if (value.weekly_metric === undefined || value.weekly_target === undefined) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "予定か週の目標を送ってください", path: ["study_schedule"] })
      return
    }
    if ((value.weekly_metric === null) !== (value.weekly_target === null)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "週の目標の指標と値は両方指定するか、両方空にしてください",
        path: ["weekly_target"],
      })
    }
  })

export type UpdateUserGoalRequest = z.infer<typeof updateUserGoalRequestSchema>

/**
 * 目標保存のレスポンススキーマ（保存後の値）
 */
export const updateUserGoalResponseSchema = z.object({
  goal: goalSchema,
})

export type UpdateUserGoalResponse = z.infer<typeof updateUserGoalResponseSchema>
