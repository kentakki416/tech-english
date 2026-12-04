/**
 * エラーの code（Postgres の SQLSTATE や ECONNREFUSED など）を、cause をたどって最初に見つかったものを返す。
 * Drizzle のクエリのエラー（DrizzleQueryError）は code を持たず、cause に pg のエラーを持つ
 */
const findErrorCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) return undefined
  if ("code" in error && typeof error.code === "string") return error.code
  if ("cause" in error) return findErrorCode(error.cause)
  return undefined
}

/**
 * コマンドが失敗したときの出力。error の message は出さず、code だけを付ける。
 * DrizzleQueryError は message に params（email などの入力）を含み、pg のエラーの message も入力の値を含むことがある
 */
export const formatCommandFailure = (summary: string, error: unknown): string => {
  const code = findErrorCode(error)
  return code ? `${summary} (code=${code})` : summary
}
