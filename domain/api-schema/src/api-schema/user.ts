import { z } from "zod"

/**
 * Intl.DateTimeFormat が受け付けるタイムゾーン名かを判定する
 */
const isValidTimeZone = (value: string): boolean => {
  // Intl.supportedValuesOf("timeZone") の一覧では検証しない。ICU の正規名だけの一覧で、
  // UTC が含まれず、Asia/Kolkata のような新しい名前も欠けることがあるため（ブラウザや端末が返す名前と食い違う）
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value })
    return true
  } catch {
    return false
  }
}

/**
 * Intl.DateTimeFormat が受け付ける IANA タイムゾーン名（UTC や別名も含む）。正規名に直さず、受け取ったまま保存する
 */
export const timezoneSchema = z.string().min(1).max(64).refine((value) => isValidTimeZone(value), {
  message: "Invalid time zone",
})

// GET /api/user - 認証中ユーザーの取得

export const getUserResponseSchema = z.object({
  avatar_url: z.string().nullable(),
  created_at: z.string(),
  email: z.string().nullable(),
  id: z.number(),
  name: z.string().nullable(),
  timezone: z.string(),
})

export type GetUserResponse = z.infer<typeof getUserResponseSchema>

// PATCH /api/user - タイムゾーンの変更

export const updateUserRequestSchema = z.object({
  timezone: timezoneSchema,
})

export type UpdateUserRequest = z.infer<typeof updateUserRequestSchema>

export const updateUserResponseSchema = z.object({
  id: z.number(),
  avatar_url: z.string().nullable(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  timezone: z.string(),
  created_at: z.string(),
})

export type UpdateUserResponse = z.infer<typeof updateUserResponseSchema>

// DELETE /api/user - アカウントの削除

/**
 * 削除の確認で入力させる文言
 */
export const DELETE_ACCOUNT_CONFIRMATION_TEXT = "delete my account"

/**
 * 成功は 204（ボディなし）なので、レスポンススキーマは無い
 */
export const deleteUserRequestSchema = z.object({
  confirmation: z.literal(DELETE_ACCOUNT_CONFIRMATION_TEXT),
  /**
   * 削除を実行した端末の refresh token。渡されたらその場で失効させる
   */
  refresh_token: z.string().min(1).optional(),
})

export type DeleteUserRequest = z.infer<typeof deleteUserRequestSchema>
