/**
 * 読み上げの音声の URL を、base の URL とストレージのキーから作る。base の末尾とキーの先頭のスラッシュを除いてつなぐ
 */
export const buildAudioUrl = (baseUrl: string, key: string): string =>
  `${baseUrl.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`

/**
 * 読み上げの音声の URL の base を決める。AUDIO_PUBLIC_URL_BASE があればそれを、無ければ production 以外では api の /media の URL を、production では null を返す
 */
export const resolveAudioPublicUrlBase = (input: {
  audioPublicUrlBase: string | undefined
  nodeEnv: string
  port: number
}): string | null => {
  if (input.audioPublicUrlBase) return input.audioPublicUrlBase
  /**
   * production の api は /media を配信しないので、ローカルにフォールバックしない
   */
  return input.nodeEnv === "production" ? null : `http://localhost:${input.port}/media`
}
