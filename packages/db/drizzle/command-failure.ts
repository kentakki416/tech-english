/**
 * エラーの code（Postgres の SQLSTATE や ECONNREFUSED など）を、error から cause をたどって最初に見つかったものを返す。無ければ undefined
 */
const findErrorCode = (error: unknown): string | undefined => {
  if (!(error instanceof Error)) return undefined
  if ("code" in error && typeof error.code === "string") return error.code
  // Drizzle のクエリのエラー（DrizzleQueryError）は code を持たず、cause に pg のエラーを持つ
  if ("cause" in error) return findErrorCode(error.cause)
  return undefined
}

/**
 * コマンドが失敗したときに出す文を作る。summary に、エラーの code があれば `(code=...)` を付け、error の message は出さない
 */
export const formatCommandFailure = (summary: string, error: unknown): string => {
  // DrizzleQueryError は message に params（email などの入力）を含み、pg のエラーの message も入力の値を含むことがあるので、code だけを付ける
  const code = findErrorCode(error)
  return code ? `${summary} (code=${code})` : summary
}
