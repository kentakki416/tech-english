import { randomUUID } from "node:crypto"

import jwt, { type Secret, type SignOptions } from "jsonwebtoken"

import { env } from "../env"

const JWT_ADMIN_ACCESS_SECRET: Secret = env.JWT_ADMIN_ACCESS_SECRET
const JWT_ADMIN_REFRESH_SECRET: Secret = env.JWT_ADMIN_REFRESH_SECRET
const JWT_ACCESS_EXPIRATION = env.JWT_ACCESS_EXPIRATION as SignOptions["expiresIn"]
const JWT_REFRESH_EXPIRATION = env.JWT_REFRESH_EXPIRATION as SignOptions["expiresIn"]

export type AdminAccessTokenPayload = {
  adminId: number
  exp?: number
  iat?: number
}

export type AdminRefreshTokenPayload = {
  adminId: number
  exp?: number
  iat?: number
  jti: string
}

/**
 * admin の access token を、admin の access 用の鍵で `{ adminId }` に署名して発行する。期限は JWT_ACCESS_EXPIRATION
 */
export const generateAdminAccessToken = (adminId: number): string =>
  jwt.sign({ adminId }, JWT_ADMIN_ACCESS_SECRET, { expiresIn: JWT_ACCESS_EXPIRATION })

/**
 * admin の refresh token を、新しい jti（UUID）を付けて admin の refresh 用の鍵で署名して発行し、jti とトークンを返す。期限は JWT_REFRESH_EXPIRATION
 */
export const generateAdminRefreshToken = (adminId: number): { jti: string; token: string } => {
  const jti = randomUUID()
  const token = jwt.sign({ adminId, jti }, JWT_ADMIN_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRATION })
  return { jti, token }
}

export const adminTokenGenerators = {
  generateAccessToken: generateAdminAccessToken,
  generateRefreshToken: generateAdminRefreshToken,
}

/**
 * admin の access token を検証して payload を返す。署名・期限が正しくないか、payload の adminId が数値でない・jti を持つときは null を返す
 */
export const verifyAdminAccessToken = (token: string): AdminAccessTokenPayload | null => {
  try {
    const payload = jwt.verify(token, JWT_ADMIN_ACCESS_SECRET)
    /**
     * 鍵を写し間違えて一般ユーザーのトークン（`{ userId }`）や refresh token（`{ adminId, jti }`）が署名を通っても、ここで落とすため
     */
    if (typeof payload !== "object" || typeof payload.adminId !== "number" || "jti" in payload) return null
    return payload as AdminAccessTokenPayload
  } catch {
    return null
  }
}

/**
 * admin の refresh token を検証して payload を返す。署名・期限が正しくないか、payload の adminId が数値でない・jti が文字列でないときは null を返す
 */
export const verifyAdminRefreshToken = (token: string): AdminRefreshTokenPayload | null => {
  try {
    const payload = jwt.verify(token, JWT_ADMIN_REFRESH_SECRET)
    if (typeof payload !== "object" || typeof payload.adminId !== "number" || typeof payload.jti !== "string") {
      return null
    }
    return payload as AdminRefreshTokenPayload
  } catch {
    return null
  }
}

/**
 * admin の refresh token を検証し、jti と admin の ID（キーは userId）を返す。検証できなければ null を返す
 */
export const adminRefreshVerifier = (token: string): { jti: string; userId: number } | null => {
  const payload = verifyAdminRefreshToken(token)
  return payload ? { jti: payload.jti, userId: payload.adminId } : null
}
