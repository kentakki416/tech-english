import { randomUUID } from "node:crypto"

import jwt, { type Secret, type SignOptions } from "jsonwebtoken"

import { env } from "../env"

/**
 * シークレット / 有効期限は検証済みの env を単一の出所として参照する。
 * process.env を直接読むと env.ts の Zod 検証（secret は min(32) 等）を通らない
 * 未検証値や undefined を `as string` で握り潰す恐れがあるため使わない。
 */
const JWT_ACCESS_SECRET: Secret = env.JWT_ACCESS_SECRET
const JWT_REFRESH_SECRET: Secret = env.JWT_REFRESH_SECRET
const JWT_ACCESS_EXPIRATION = env.JWT_ACCESS_EXPIRATION as SignOptions["expiresIn"]
const JWT_REFRESH_EXPIRATION = env.JWT_REFRESH_EXPIRATION as SignOptions["expiresIn"]

export type AccessTokenPayload = {
  exp?: number
  iat?: number
  userId: number
}

export type RefreshTokenPayload = {
  exp?: number
  iat?: number
  jti: string
  userId: number
}

/**
 * 一般ユーザーの access token を `{ userId }` に署名して発行する。期限は JWT_ACCESS_EXPIRATION
 */
export const generateAccessToken = (userId: number): string => {
  return jwt.sign({ userId }, JWT_ACCESS_SECRET, { expiresIn: JWT_ACCESS_EXPIRATION })
}

/**
 * 一般ユーザーの refresh token を、新しい jti（UUID）を付けて署名して発行し、jti とトークンを返す。期限は JWT_REFRESH_EXPIRATION
 */
export const generateRefreshToken = (userId: number): { jti: string; token: string } => {
  const jti = randomUUID()
  const token = jwt.sign({ jti, userId }, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRATION })
  return { jti, token }
}

export const userTokenGenerators = { generateAccessToken, generateRefreshToken }

/**
 * 一般ユーザーの access token の署名と期限を検証して payload を返す。検証できなければ null を返す。payload の形は確かめない
 */
export const verifyAccessToken = (token: string): AccessTokenPayload | null => {
  try {
    return jwt.verify(token, JWT_ACCESS_SECRET) as AccessTokenPayload
  } catch {
    return null
  }
}

/**
 * 一般ユーザーの refresh token の署名と期限を検証して payload を返す。検証できなければ null を返す。payload の形は確かめない
 */
export const verifyRefreshToken = (token: string): RefreshTokenPayload | null => {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as RefreshTokenPayload
  } catch {
    return null
  }
}
