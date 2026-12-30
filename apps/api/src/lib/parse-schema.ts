import { z, ZodError } from "zod"

export class RequestSchemaMismatchError extends Error {
  constructor(public readonly zodError: ZodError) {
    super("Request schema mismatch")
    this.name = "RequestSchemaMismatchError"
  }
}

export class ResponseSchemaMismatchError extends Error {
  constructor(public readonly zodError: ZodError) {
    super("Response schema mismatch")
    this.name = "ResponseSchemaMismatchError"
  }
}

/**
 * リクエストの値をスキーマで検証し、スキーマの出力の値（`.transform()`・`.catch()` を通した後の値）を出力の型で返す。合わなければ RequestSchemaMismatchError を投げる
 */
export const parseRequest = <Schema extends z.ZodTypeAny>(schema: Schema, value: unknown): z.output<Schema> => {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new RequestSchemaMismatchError(result.error)
  }
  return result.data
}

/**
 * レスポンスの値をスキーマで検証し、スキーマの出力の値を返す。合わなければ ResponseSchemaMismatchError を投げる
 */
export const parseResponse = <Schema extends z.ZodTypeAny>(
  schema: Schema,
  // unknown ではなく z.input で受け、スキーマと合わない値を実行時の 500 ではなくコンパイルエラーにする
  value: z.input<Schema>,
): z.output<Schema> => {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new ResponseSchemaMismatchError(result.error)
  }
  return result.data
}
