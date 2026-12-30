import crypto from "crypto"

import type { Request, Response, NextFunction } from "express"

import { logger, logContext } from "@repo/logger"

import { LOG_EXCLUDE_PATHS } from "../const"
import { extractOriginalRequestPath } from "../lib/extract-original-request-path"

import type { AdminAuthRequest } from "./admin-auth"
import type { AuthRequest } from "./auth"

/**
 * リクエストに requestId を振り、受けたときと送り終えたとき（途中で切れたら warn）のアクセスログを残す。以降の処理のログには
 * requestId と userId をコンテキストで付ける。LOG_EXCLUDE_PATHS のパスは何もしない。
 * ステータスコードで level を分けず、エラーの内容も出さない（status / duration / path だけ）
 */
export const logRequest = (req: Request, res: Response, next: NextFunction) => {
  const requestPath = extractOriginalRequestPath(req)
  if (LOG_EXCLUDE_PATHS.some(path => path === requestPath)) {
    return next()
  }

  const startTime = Date.now()
  const requestId = crypto.randomUUID()
  const authReq = req as AuthRequest
  const userId = authReq.userId || "unauthenticated"

  logContext.run({ requestId, userId }, () => {
    logger.info("API Request Received", {
      duration: 0,
      ip: req.ip,
      method: req.method,
      path: requestPath,
      userAgent: req.get("user-agent") || "unknown",
    })

    res.on("finish", () => {
      const duration = Date.now() - startTime
      /**
       * エラーの内容は sendError（業務 4xx）と unhandledExceptionHandler（想定外の例外）がログに残すので、ここでは出さない
       */
      logger.info("API Request Completed", {
        /**
         * admin の認証（adminAuthMiddleware）はこのミドルウェアより後に動くので、終わった時点で読む
         */
        adminId: (req as AdminAuthRequest).adminId,
        duration,
        method: req.method,
        path: requestPath,
        statusCode: res.statusCode,
      })
    })

    res.on("close", () => {
      if (!res.writableEnded) {
        const duration = Date.now() - startTime

        logger.warn("API Request Closed Unexpectedly", {
          duration,
          method: req.method,
          path: requestPath,
        })
      }
    })

    next()
  })
}
