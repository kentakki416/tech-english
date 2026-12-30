import crypto from "crypto"

import type { Request, Response, NextFunction } from "express"

import { logger, logContext } from "@repo/logger"

import { LOG_EXCLUDE_PATHS } from "../const"
import { extractOriginalRequestPath } from "../lib/extract-original-request-path"

import type { AdminAuthRequest } from "./admin-auth"
import type { AuthRequest } from "./auth"

/**
 * リクエストに requestId を振り、受けたときと送り終えたとき（途中で切れたら warn）のアクセスログを残して、以降の処理のログに requestId と userId を付ける。
 * LOG_EXCLUDE_PATHS のパスは何もしない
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
      // エラーの内容は sendError と unhandledExceptionHandler がログに残すので、ここでは出さない
      logger.info("API Request Completed", {
        // adminAuthMiddleware はこの middleware より後に動くので、送り終えた時点で読む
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
