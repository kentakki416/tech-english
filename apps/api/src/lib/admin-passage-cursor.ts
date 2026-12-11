import { z } from "zod"

import type { AdminPassageListCursor } from "../repository"

/**
 * カーソルの JSON（キーを短くして URL を短く保つ）
 */
const cursorPayloadSchema = z.object({
  id: z.number().int().positive(),
  na: z.boolean(),
  /**
   * updatedAt の ISO 8601（ミリ秒まで。DB の timestamp(3) と同じ精度）
   */
  ua: z.string().datetime(),
})

/**
 * 文字列を JSON として読んだ値を返す。JSON として読めなければ、例外を投げずに null を返す
 */
const tryParseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * admin の問題の一覧の続きの位置（id・要対応か・updatedAt）を、キーを短くした JSON にして base64url の文字列にする
 */
export const encodeAdminPassageCursor = (cursor: AdminPassageListCursor): string =>
  Buffer.from(
    JSON.stringify({ id: cursor.id, na: cursor.needsAttention, ua: cursor.updatedAt.toISOString() }),
    "utf8",
  ).toString("base64url")

/**
 * encodeAdminPassageCursor で作ったカーソルの文字列を、admin の問題の一覧の続きの位置に戻す。base64url・JSON・形のどれかが不正なら null を返す
 */
export const decodeAdminPassageCursor = (encodedCursor: string): AdminPassageListCursor | null => {
  const parsed = cursorPayloadSchema.safeParse(tryParseJson(Buffer.from(encodedCursor, "base64url").toString("utf8")))
  if (!parsed.success) return null
  return { id: parsed.data.id, needsAttention: parsed.data.na, updatedAt: new Date(parsed.data.ua) }
}
