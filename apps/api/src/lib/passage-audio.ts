/**
 * 末尾のスラッシュを除いた base と、先頭のスラッシュを除いたキーをつなぐ
 */
export const buildAudioUrl = (baseUrl: string, key: string): string =>
  `${baseUrl.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`

/**
 * production の api は /media を配信しないので、AUDIO_PUBLIC_URL_BASE が無ければローカルにフォールバックせず null にする
 */
export const resolveAudioPublicUrlBase = (input: {
  audioPublicUrlBase: string | undefined
  nodeEnv: string
  port: number
}): string | null => {
  if (input.audioPublicUrlBase) return input.audioPublicUrlBase
  return input.nodeEnv === "production" ? null : `http://localhost:${input.port}/media`
}
