import { z } from "zod"

import type { Redis } from "@repo/redis"

import type { RefreshTokenRepository, RotatedTokens } from "../refresh-token-repository"

const rotatedTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
})

/**
 * キーは `{keyPrefix}:{jti}` と、ローテーションの猶予の `{keyPrefix}_rotated:{jti}`。
 * 一般ユーザーは既定の `refresh_token`、admin は `admin_refresh_token` で作り、同じ Redis の中で混ざらないようにする
 * （接頭辞は 2 つのキーの両方に掛ける。片方だけだと、猶予の記録が一般ユーザーと admin で同じ空間に入る）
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
    /**
     * `{keyPrefix}:*` と混ざらないよう別の接頭辞にする
     */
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
