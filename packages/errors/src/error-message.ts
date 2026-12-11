/**
 * 投げられた値から、ログや記録に残すエラーのメッセージを取り出す。Error でない値は String にする
 */
export const convertErrorToMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/**
 * 投げられた値を、ログや記録に残す `エラーの種類: メッセージ` の文字列にする。name が Error のままならクラス名を種類にし、Error でない値は String にする
 */
export const describeError = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error)
  const kind = error.name === "Error" ? error.constructor.name : error.name
  return `${kind}: ${error.message}`
}
