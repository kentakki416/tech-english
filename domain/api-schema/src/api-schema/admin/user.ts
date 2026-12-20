import { z } from "zod"

import { ADMIN_USER_SORTS, MAX_SERIAL_ID, PLAN_SOURCES } from "@repo/domain"

import {
  getUserAttemptsQueryStringSchema,
  getUserAttemptsResponseSchema,
  getUserCalendarQueryStringSchema,
  getUserCalendarResponseSchema,
  getUserStatsResponseSchema,
} from "../learning-record"
import { getUserPlanResponseSchema, planSchema } from "../plan"
import { getVocabularySummaryResponseSchema } from "../vocabulary"

// ========================================================
// 共通: ユーザーの項目
// ========================================================

const adminUserBaseSchema = z.object({
  id: z.number().int(),
  avatar_url: z.string().nullable(),
  email: z.string().nullable(),
  /**
   * 最後に問題を解いた・単語帳で答えた・文法を学んだ日（学習したときのユーザーのタイムゾーンの日付）。学習していなければ null
   */
  last_studied_date: z.string().nullable(),
  name: z.string().nullable(),
  /**
   * ログイン方法（auth_accounts.provider。"github" / "google" / "dev" など。名前順・重複なし）
   */
  providers: z.array(z.string()),
  /**
   * 登録日時（ISO 8601）
   */
  created_at: z.string(),
})

/**
 * ユーザー一覧の並べ替えの列（admin は @repo/domain を import できないので、domain の AdminUserSort と同じ集合の型をここからも出す）
 */
export const adminUserSortSchema = z.enum(ADMIN_USER_SORTS)

export type AdminUserSort = z.infer<typeof adminUserSortSchema>

// ========================================================
// GET /api/admin/user - ユーザー一覧
// ========================================================

/**
 * ユーザー一覧のクエリ文字列スキーマ。page は 1 始まり（大きすぎる値で OFFSET があふれないよう上限を置く）
 */
export const getAdminUserListQueryStringSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  /**
   * 名前・メールアドレスの部分一致
   */
  q: z.string().trim().min(1).max(200).optional(),
  sort: adminUserSortSchema.default("created_at"),
})

/**
 * ユーザー一覧のレスポンススキーマ。total は絞り込んだ全体の件数
 */
export const getAdminUserListResponseSchema = z.object({
  limit: z.number().int(),
  page: z.number().int(),
  total: z.number().int(),
  users: z.array(adminUserBaseSchema.extend({
    solved_attempts: z.number().int(),
  })),
})

export type GetAdminUserListQueryString = z.infer<typeof getAdminUserListQueryStringSchema>
export type GetAdminUserListResponse = z.infer<typeof getAdminUserListResponseSchema>

// ========================================================
// GET /api/admin/user/:id - ユーザーの詳細
// ========================================================

/**
 * ユーザーの詳細のパスパラメータスキーマ
 */
export const getAdminUserPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

/**
 * ユーザーの詳細のレスポンススキーマ。stats・vocabulary はマイページ（/api/user/stats・/api/vocabulary/summary）と同じ形。
 * plan は今のプランと決済の購読で、/api/user/plan の ends_at・is_promo_pro・plan・subscription と同じ形。
 * plan_changes はプランの変更の履歴の、変えた時刻の新しい順の数件。時刻は ISO 8601 で、ends_at は変えた後の期限（null は期限なし）、
 * from_plan は変える前の実際のプラン、source は手で変えた（manual）か決済（stripe）か、reason は手のときはメモ、決済のときは Stripe のイベントの種類
 */
export const getAdminUserResponseSchema = z.object({
  plan: getUserPlanResponseSchema.pick({ ends_at: true, is_promo_pro: true, plan: true, subscription: true }),
  plan_changes: z.array(z.object({
    id: z.number().int(),
    changed_at: z.string(),
    ends_at: z.string().nullable(),
    from_plan: planSchema,
    reason: z.string().nullable(),
    source: z.enum(PLAN_SOURCES),
    to_plan: planSchema,
  })),
  stats: getUserStatsResponseSchema,
  user: adminUserBaseSchema.extend({
    timezone: z.string(),
  }),
  vocabulary: getVocabularySummaryResponseSchema,
})

export type GetAdminUserPathParam = z.infer<typeof getAdminUserPathParamSchema>
export type GetAdminUserResponse = z.infer<typeof getAdminUserResponseSchema>

// ========================================================
// GET /api/admin/user/:id/calendar・/attempts - ユーザー向けと同じ形
// ========================================================

/**
 * 学習カレンダーのパスパラメータスキーマ
 */
export const getAdminUserCalendarPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export const getAdminUserCalendarQueryStringSchema = getUserCalendarQueryStringSchema
export const getAdminUserCalendarResponseSchema = getUserCalendarResponseSchema

/**
 * 学習履歴のパスパラメータスキーマ
 */
export const getAdminUserAttemptsPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export const getAdminUserAttemptsQueryStringSchema = getUserAttemptsQueryStringSchema
export const getAdminUserAttemptsResponseSchema = getUserAttemptsResponseSchema

export type GetAdminUserCalendarResponse = z.infer<typeof getAdminUserCalendarResponseSchema>
export type GetAdminUserAttemptsResponse = z.infer<typeof getAdminUserAttemptsResponseSchema>
