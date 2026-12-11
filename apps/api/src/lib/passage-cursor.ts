import { z } from "zod"

import type { PassageCursor } from "../repository"

/**
 * カーソルの JSON（キーを短くして URL を短く保つ）
 */
const cursorPayloadSchema = z.object({
  id: z.number().int().positive(),
  /**
   * publishedAt の ISO 8601（ミリ秒まで。DB の timestamp(3) と同じ精度）
   */
  pa: z.string().datetime(),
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
 * 公開中の問題の一覧の続きの位置（id・publishedAt）を、キーを短くした JSON にして base64url の文字列にする
 */
export const encodePassageCursor = (cursor: PassageCursor): string =>
  Buffer.from(JSON.stringify({ id: cursor.id, pa: cursor.publishedAt.toISOString() }), "utf8").toString("base64url")

/**
 * encodePassageCursor で作ったカーソルの文字列を、公開中の問題の一覧の続きの位置に戻す。base64url・JSON・形のどれかが不正なら null を返す
 */
export const decodePassageCursor = (encodedCursor: string): PassageCursor | null => {
  const parsed = cursorPayloadSchema.safeParse(tryParseJson(Buffer.from(encodedCursor, "base64url").toString("utf8")))
  if (!parsed.success) return null
  return { id: parsed.data.id, publishedAt: new Date(parsed.data.pa) }
}
