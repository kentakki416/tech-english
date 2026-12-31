import { NextFunction, Request, Response } from "express"

import { ErrorResponse } from "@repo/api-schema"

import { ADMIN_PATH_PREFIX, PUBLIC_PATHS } from "../const"
import { isPathUnderPrefix } from "../lib/is-path-under-prefix"
import { verifyAccessToken } from "../lib/jwt"

export interface AuthRequest extends Request {
  /**
   * PUBLIC_PATHS（未ログインでも呼べる）と ADMIN_PATH_PREFIX の下では無いことがある。それ以外のパスでは、authMiddleware を通った時点で必ずある
   */
  userId?: number
}

/**
 * Authorization の Bearer の access token を検証し、userId を返す。ヘッダが無い・Bearer でない・検証できない（検証で throw したときも）ときは undefined を返す
 */
const findAccessTokenUserId = (authHeader: string | undefined): number | undefined => {
  if (!authHeader?.startsWith("Bearer ")) return undefined
  try {
    return verifyAccessToken(authHeader.substring(7))?.userId
  } catch {
    return undefined
  }
}

/**
 * 一般ユーザーのリクエストを Bearer の access token で認証し、`req.userId` に入れる。`/api/admin` の下は見ずに通し、PUBLIC_PATHS はトークンが無くても通し、
 * ほかのパスはトークンが無い・検証できなければ 401、検証で throw したら 500 を返す
 */
export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  // admin の API は mount の中の adminAuthMiddleware が認証するので、ここで検証すると admin のトークンが 401 になる。
  // 大文字小文字の違う /API/ADMIN/... もここは通るが、admin の Router に届く前に adminAuthMiddleware を必ず通る
  if (isPathUnderPrefix(req.path, ADMIN_PATH_PREFIX)) {
    return next()
  }

  // 公開のパスでもトークンを見る。見ずに通すと、有効なトークンを渡しても userId が入らず、行動イベントが記録されない
  if (PUBLIC_PATHS.some(p => isPathUnderPrefix(req.path, p))) {
    const optionalUserId = findAccessTokenUserId(req.headers.authorization)
    if (optionalUserId !== undefined) {
      req.userId = optionalUserId
    }
    return next()
  }

  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const errorResponse: ErrorResponse = {
        error: "No token provided",
        status_code: 401,
      }
      return res.status(401).json(errorResponse)
    }

    const token = authHeader.substring(7)
    const payload = verifyAccessToken(token)

    if (!payload) {
      const errorResponse: ErrorResponse = {
        error: "Invalid or expired token",
        status_code: 401,
      }
      return res.status(401).json(errorResponse)
    }

    req.userId = payload.userId
    return next()
  } catch {
    const errorResponse: ErrorResponse = {
      error: "Authentication failed",
      status_code: 500,
    }
    res.status(500).json(errorResponse)
  }
}