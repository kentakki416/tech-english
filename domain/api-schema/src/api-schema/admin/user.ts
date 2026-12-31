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

// 共通: ユーザーの項目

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
   * ログイン方法（`auth_accounts` テーブルの `provider` カラムの値。"github"・"google"・"dev" など）。名前順で、重複しない
   */
  providers: z.array(z.string()),
  /**
   * ISO 8601
   */
  created_at: z.string(),
})

export const adminUserSortSchema = z.enum(ADMIN_USER_SORTS)

export type AdminUserSort = z.infer<typeof adminUserSortSchema>

// GET /api/admin/user - ユーザー一覧

/**
 * page に上限を置くのは、OFFSET が bigint に入らないほど大きい page で DB のエラーにならないようにするため（10,000 はその境目よりずっと小さい）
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
 * total は、このページではなく絞り込んだ全体の件数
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

// GET /api/admin/user/:id - ユーザーの詳細

export const getAdminUserPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

/**
 * plan_changes は、変えた時刻の新しい順の数件。時刻は ISO 8601 で、ends_at は変えた後の期限（null は期限なし）、
 * from_plan は変える前の実際のプラン、reason は source が manual のときはメモ、stripe のときは Stripe のイベントの種類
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

// GET /api/admin/user/:id/calendar・/attempts - ユーザー向けと同じ形

export const getAdminUserCalendarPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export const getAdminUserCalendarQueryStringSchema = getUserCalendarQueryStringSchema
export const getAdminUserCalendarResponseSchema = getUserCalendarResponseSchema

export const getAdminUserAttemptsPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export const getAdminUserAttemptsQueryStringSchema = getUserAttemptsQueryStringSchema
export const getAdminUserAttemptsResponseSchema = getUserAttemptsResponseSchema

export type GetAdminUserCalendarResponse = z.infer<typeof getAdminUserCalendarResponseSchema>
export type GetAdminUserAttemptsResponse = z.infer<typeof getAdminUserAttemptsResponseSchema>
