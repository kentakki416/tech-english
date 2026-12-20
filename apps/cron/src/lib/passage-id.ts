import { z } from "zod"

/**
 * passages.id は serial（int4）なので、その上限を超える値は DB に渡す前に弾く
 */
const MAX_PASSAGE_ID = 2_147_483_647

/**
 * 引数の文字列を問題の id にする Zod のスキーマ。符号・小数点・指数・16 進などを Number に通す前に弾き、正の整数だけを受け付ける
 */
export const passageIdSchema = z
  .string()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.number().int().positive().max(MAX_PASSAGE_ID))
