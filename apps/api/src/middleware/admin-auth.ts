import { NextFunction, Request, Response } from "express"

import { ErrorResponse } from "@repo/api-schema"
import { logContext, logger } from "@repo/logger"

import { ADMIN_PUBLIC_PATHS } from "../const"
import { verifyAdminAccessToken } from "../lib/admin-jwt"
import { extractOriginalRequestPath } from "../lib/extract-original-request-path"

export interface AdminAuthRequest extends Request {
  /**
   * ADMIN_PUBLIC_PATHS に無いパスでは、adminAuthMiddleware を通った時点で必ずある
   */
  adminId?: number
}

/**
 * mount からの相対のパスが、admin の access token を求めないパス（ADMIN_PUBLIC_PATHS）かを決める。
 * 大文字小文字と末尾の `/` は区別せず、下の階層（`/auth/google/x`）は公開のパスにしない
 */
const isAdminPublicPath = (path: string): boolean => {
  /**
   * Express 5 の Router も大文字小文字と末尾の `/` を区別せずにルートへ届けるので、そろえてから比べる
   */
  const normalizedPath = path.toLowerCase().replace(/\/$/, "")
  return ADMIN_PUBLIC_PATHS.some(p => p.toLowerCase() === normalizedPath)
}

/**
 * admin の認証で拒否したリクエストの method と path を warn に残し、`error` を載せた 401 を返す。トークンはログに出さない
 */
const rejectAdminRequest = (req: Request, res: Response, error: string) => {
  logger.warn("Admin authentication failed", { method: req.method, path: extractOriginalRequestPath(req) })
  const errorResponse: ErrorResponse = { error, status_code: 401 }
  return res.status(401).json(errorResponse)
}

/**
 * `/api/admin` の下のリクエストを admin の access token（Bearer）で認証する。公開のパス（ADMIN_PUBLIC_PATHS）はそのまま通し、
 * それ以外はトークンが無い・検証できなければ 401 を返す。通したら `req.adminId` を埋め、以降のログのコンテキストに adminId を足す
 */
export const adminAuthMiddleware = (req: AdminAuthRequest, res: Response, next: NextFunction) => {
  /**
   * ここでの req.path は mount からの相対（/auth/google など）
   */
  if (isAdminPublicPath(req.path)) {
    return next()
  }

  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith("Bearer ")) {
    return rejectAdminRequest(req, res, "No token provided")
  }

  const payload = verifyAdminAccessToken(authHeader.substring(7))
  if (!payload) {
    return rejectAdminRequest(req, res, "Invalid or expired token")
  }

  req.adminId = payload.adminId
  /**
   * logRequest は全体に掛かっていて、ここより先に動く（userId しか積めない）。
   * 以降のログに adminId が付くよう、今のログのコンテキストに足して続きを動かす
   */
  return logContext.run({ ...logContext.getStore(), adminId: payload.adminId }, () => next())
}
