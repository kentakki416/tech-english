/**
 * 音声の生成の失敗を、記録とログに残す `エラーの種類: message` の文字列にする。name が Error のままならクラス名を種類にし、Error でない値は String にする
 */
export const describeAudioError = (error: unknown): string => {
  if (!(error instanceof Error)) return String(error)
  const kind = error.name === "Error" ? error.constructor.name : error.name
  return `${kind}: ${error.message}`
}
