import type { Request, Response } from "express"

import { ErrorResponse } from "@repo/api-schema"
import { ApiError } from "@repo/errors"
import { logger } from "@repo/logger"

import { extractOriginalRequestPath } from "./extract-original-request-path"

/**
 * 業務エラー（ApiError）を warn のログに残してから、そのステータスコードで、エラーのレスポンス（details があれば含める）を返す
 */
export const sendError = (req: Request, res: Response, error: ApiError) => {
  logger.warn("API business error", {
    method: req.method,
    path: extractOriginalRequestPath(req),
    statusCode: error.statusCode,
    type: error.type,
  })
  const errorResponse: ErrorResponse = {
    ...(error.details === undefined ? {} : { details: error.details }),
    error: error.message,
    status_code: error.statusCode,
  }
  return res.status(error.statusCode).json(errorResponse)
}
