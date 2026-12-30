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

/**
 * throw・reject された値を、ログに渡せる Error にする。Error はそのまま返し、Error でない値は String にした値をメッセージにする。
 * Error かを調べるか String にすると投げる値（取り消した Proxy・toString を持たないオブジェクトなど）でも投げず、固定の文言の Error を返す
 */
export const convertThrownValueToError = (thrownValue: unknown): Error => {
  try {
    return thrownValue instanceof Error ? thrownValue : new Error(String(thrownValue))
  } catch {
    return new Error("Thrown value could not be converted to a string")
  }
}
