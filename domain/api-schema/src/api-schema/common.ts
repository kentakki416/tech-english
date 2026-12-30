import { z } from "zod"

import { MAX_SERIAL_ID } from "@repo/domain"

// 共通: エラーレスポンス

/**
 * `@repo/errors` の ApiErrorDetail と同じ形
 */
export const errorDetailSchema = z.object({
  code: z.string(),
  message: z.string(),
  meta: z.record(z.union([z.number(), z.string()])).optional(),
  path: z.array(z.union([z.number(), z.string()])),
})

/**
 * `details` は、原因の詳細を返すエンドポイント（admin の問題の公開など）だけが付ける
 */
export const errorResponseSchema = z.object({
  details: z.array(errorDetailSchema).optional(),
  error: z.string(),
  status_code: z.number(),
})

export type ErrorDetail = z.infer<typeof errorDetailSchema>
export type ErrorResponse = z.infer<typeof errorResponseSchema>

// 共通: 成功メッセージレスポンス

export const messageResponseSchema = z.object({
  message: z.string(),
})

export type MessageResponse = z.infer<typeof messageResponseSchema>

// 共通: カーソルベースページネーション

export const cursorPaginationQueryStringSchema = z.object({
  cursor: z.coerce.number().int().positive().max(MAX_SERIAL_ID).optional(),
  limit: z.coerce.number().int().positive().max(100).default(20),
})

export type CursorPaginationQueryString = z.infer<typeof cursorPaginationQueryStringSchema>

export const cursorPaginationMetaSchema = z.object({
  has_more: z.boolean(),
  next_cursor: z.number().nullable(),
})

export type CursorPaginationMeta = z.infer<typeof cursorPaginationMetaSchema>

/**
 * 要素のスキーマから、カーソルで次のページを取る一覧のレスポンスのスキーマ（data・has_more・next_cursor）を作る
 */
export const paginatedResponseSchema = <ItemSchema extends z.ZodTypeAny>(itemSchema: ItemSchema) =>
  z.object({
    data: z.array(itemSchema),
    has_more: z.boolean(),
    next_cursor: z.number().nullable(),
  })

// 共通: web のサーバーが渡す利用者の IP

export const WEB_CLIENT_IP_HEADER = "x-web-client-ip"

/**
 * web と api で共有する秘密（env の `WEB_CLIENT_IP_SECRET`）を入れる
 */
export const WEB_CLIENT_IP_SECRET_HEADER = "x-web-client-ip-secret"
