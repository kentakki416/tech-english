/**
 * ローテーションで旧 refresh token の代わりに発行したペア
 */
export type RotatedTokens = {
  accessToken: string
  refreshToken: string
}

/**
 * ローテーション時は新 jti を save し、旧 jti → 発行したペアを短い猶予の間だけ saveRotatedTokens で残してから、旧 jti を delete する。
 */
export interface RefreshTokenRepository {
  /**
   * jti の refresh token の記録を消し、その refresh token を使えなくする。記録が無ければ何もしない
   */
  delete(jti: string): Promise<void>
  /**
   * ローテーションで旧 jti の代わりに発行したペアを返す。猶予を過ぎた（TTL で消えた）・形が合わない値は null
   */
  findRotatedTokens(jti: string): Promise<RotatedTokens | null>
  /**
   * jti の refresh token の持ち主の ID を返す。期限を過ぎた（TTL で消えた）・消した refresh token なら null
   */
  findUserId(jti: string): Promise<number | null>
  /**
   * jti の refresh token を、持ち主の ID と一緒に ttlSeconds 秒の間だけ記録する
   */
  save(jti: string, userId: number, ttlSeconds: number): Promise<void>
  /**
   * ローテーションで旧 jti の代わりに発行したペアを、ttlSeconds 秒の間だけ記録する
   */
  saveRotatedTokens(jti: string, tokens: RotatedTokens, ttlSeconds: number): Promise<void>
}
