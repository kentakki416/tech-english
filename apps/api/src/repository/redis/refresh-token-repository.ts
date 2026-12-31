import { z } from "zod"

import type { Redis } from "@repo/redis"

import type { RefreshTokenRepository, RotatedTokens } from "../refresh-token-repository"

const rotatedTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
})

/**
 * refresh token の持ち主の ID と、ローテーションで旧 jti の代わりに発行したペアを、jti ごとに期限付きで Redis に記録する。
 * キーは keyPrefix ごとに分かれるので、keyPrefix を変えて作れば同じ Redis の中で記録が混ざらない
 */
export class IoRedisRefreshTokenRepository implements RefreshTokenRepository {
  private _keyPrefix: string
  private _redis: Redis

  constructor(redis: Redis, keyPrefix = "refresh_token") {
    this._keyPrefix = keyPrefix
    this._redis = redis
  }

  /**
   * jti の refresh token の持ち主を記録する Redis のキー（`{keyPrefix}:{jti}`）を作る
   */
  private _buildTokenKey(jti: string): string {
    return `${this._keyPrefix}:${jti}`
  }

  /**
   * ローテーション済みの旧 jti の代わりに発行したペアを記録する Redis のキー（`{keyPrefix}_rotated:{jti}`）を作る
   */
  private _buildRotatedTokensKey(jti: string): string {
    // `{keyPrefix}:*` と混ざらず、keyPrefix ごとにも分かれるよう、keyPrefix に `_rotated` を足した接頭辞にする
    return `${this._keyPrefix}_rotated:${jti}`
  }

  public async save(jti: string, userId: number, ttlSeconds: number): Promise<void> {
    await this._redis.set(this._buildTokenKey(jti), String(userId), "EX", ttlSeconds)
  }

  public async findUserId(jti: string): Promise<number | null> {
    const raw = await this._redis.get(this._buildTokenKey(jti))
    return raw === null ? null : Number(raw)
  }

  public async delete(jti: string): Promise<void> {
    await this._redis.del(this._buildTokenKey(jti))
  }

  public async saveRotatedTokens(jti: string, tokens: RotatedTokens, ttlSeconds: number): Promise<void> {
    const value: RotatedTokens = { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
    await this._redis.set(this._buildRotatedTokensKey(jti), JSON.stringify(value), "EX", ttlSeconds)
  }

  public async findRotatedTokens(jti: string): Promise<RotatedTokens | null> {
    const raw = await this._redis.get(this._buildRotatedTokensKey(jti))
    if (raw === null) return null
    const parsed = rotatedTokensSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  }
}
