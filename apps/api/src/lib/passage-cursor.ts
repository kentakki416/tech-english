import { z } from "zod"

import { isPassageDifficulty, PASSAGE_LIST_SORTS, type PassageListSort } from "@repo/domain"

import type { PassageCursor } from "../repository"

/**
 * カーソルの JSON（キーを短くして URL を短く保つ）
 */
const cursorPayloadSchema = z.object({
  id: z.number().int().positive(),
  d: z.number().int().refine(isPassageDifficulty),
  /**
   * publishedAt の ISO 8601（ミリ秒まで。DB の timestamp(3) と同じ精度）
   */
  pa: z.string().datetime(),
  /**
   * 並べ替えが違う一覧の cursor を渡されたときに、別の並びの位置として読まないよう、作ったときの並べ替えを持つ
   */
  s: z.enum(PASSAGE_LIST_SORTS),
  wc: z.number().int().nonnegative(),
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
 * 公開中の問題の一覧の続きの位置（id・難易度・publishedAt・語数）と並べ替えを、キーを短くした JSON にして base64url の文字列にする
 */
export const encodePassageCursor = (cursor: PassageCursor, sort: PassageListSort): string =>
  Buffer.from(
    JSON.stringify({ id: cursor.id, d: cursor.difficulty, pa: cursor.publishedAt.toISOString(), s: sort, wc: cursor.wordCount }),
    "utf8",
  ).toString("base64url")

/**
 * encodePassageCursor で作ったカーソルの文字列を、公開中の問題の一覧の続きの位置に戻す。
 * base64url・JSON・形のどれかが不正か、作ったときの並べ替えが sort と違えば null を返す
 */
export const decodePassageCursor = (encodedCursor: string, sort: PassageListSort): PassageCursor | null => {
  const parsed = cursorPayloadSchema.safeParse(tryParseJson(Buffer.from(encodedCursor, "base64url").toString("utf8")))
  if (!parsed.success || parsed.data.s !== sort) return null
  return { id: parsed.data.id, difficulty: parsed.data.d, publishedAt: new Date(parsed.data.pa), wordCount: parsed.data.wc }
}
