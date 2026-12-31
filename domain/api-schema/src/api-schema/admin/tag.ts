import { z } from "zod"

import { MAX_SERIAL_ID, TAG_COLORS } from "@repo/domain"

// 共通: タグの入力・出力の部品

export const tagColorSchema = z.enum(TAG_COLORS)

/**
 * カンマは、ユーザーの問題一覧の URL がタグをカンマ区切りで持つ（?tag=react,rust）ので使えない
 */
export const tagNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(30)
  .refine((value) => !value.includes(","), { message: "Tag name must not contain a comma" })

export const tagSchema = z.object({
  id: z.number().int(),
  color: tagColorSchema,
  name: z.string(),
})

export type TagResponse = z.infer<typeof tagSchema>

// GET /api/admin/tag - タグの一覧

/**
 * 名前の順（大文字・小文字を区別しない）
 */
export const getTagListResponseSchema = z.object({
  tags: z.array(
    tagSchema.extend({
      source_count: z.number().int(),
    }),
  ),
})

export type GetTagListResponse = z.infer<typeof getTagListResponseSchema>

// POST /api/admin/tag - タグの作成

/**
 * color を省くと api が自動で割り当てる
 */
export const createTagRequestSchema = z.object({
  color: tagColorSchema.optional(),
  name: tagNameSchema,
})

export const createTagResponseSchema = tagSchema

export type CreateTagRequest = z.infer<typeof createTagRequestSchema>
export type CreateTagResponse = z.infer<typeof createTagResponseSchema>

// PUT /api/admin/tag/:id - タグの名前と色の変更

export const updateTagPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export const updateTagRequestSchema = z.object({
  color: tagColorSchema,
  name: tagNameSchema,
})

export const updateTagResponseSchema = tagSchema

export type UpdateTagPathParam = z.infer<typeof updateTagPathParamSchema>
export type UpdateTagRequest = z.infer<typeof updateTagRequestSchema>
export type UpdateTagResponse = z.infer<typeof updateTagResponseSchema>

// DELETE /api/admin/tag/:id - タグの削除

/**
 * 成功は 204（ボディなし）なので、レスポンススキーマは無い
 */
export const deleteTagPathParamSchema = z.object({
  id: z.coerce.number().int().positive().max(MAX_SERIAL_ID),
})

export type DeleteTagPathParam = z.infer<typeof deleteTagPathParamSchema>
