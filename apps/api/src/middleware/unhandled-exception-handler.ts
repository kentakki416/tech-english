import { NextFunction, Request, Response } from "express"

import { ErrorResponse } from "@repo/api-schema"
import { ApiError, badRequestError, payloadTooLargeError } from "@repo/errors"
import { logger } from "@repo/logger"

import { RequestSchemaMismatchError, ResponseSchemaMismatchError } from "../lib/parse-schema"
import { sendError } from "../lib/send-error"

/**
 * body の読み取り（express.json() など）が投げたエラーのうち、送り手の誤りによるものを ApiError にして返す。
 * JSON として読めない body は 400、上限より大きい body は 413 にし、それ以外のエラーは undefined を返す
 */
const convertBodyParseErrorToApiError = (err: unknown): ApiError | undefined => {
  if (typeof err !== "object" || err === null || !("type" in err)) {
    return undefined
  }
  if (err.type === "entity.parse.failed") {
    return badRequestError("Invalid JSON body")
  }
  if (err.type === "entity.too.large") {
    return payloadTooLargeError("Request body too large")
  }
  return undefined
}

/**
 * Controller・middleware が投げた例外をレスポンスにする。body が JSON として読めない・上限より大きいものは 400・413、リクエストのスキーマ違反は
 * 400（いずれも warn）、レスポンスのスキーマ違反とそれ以外は 500（error）を返す。レスポンスを送り始めた後なら error のログだけを残し、
 * 送っている途中なら Express の既定のエラーハンドラに渡す
 */
export const unhandledExceptionHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    logger.error(
      "Unhandled exception after the response started",
      err instanceof Error ? err : new Error(String(err)),
      {
        method: req.method,
        path: req.path,
      },
    )
    /**
     * 送り終えていれば、クライアントにはもう届いている。既定のエラーハンドラに渡すと接続が切られ、
     * 同じ接続で続くリクエストが失敗するので、何もしない
     */
    if (res.writableEnded) {
      return
    }
    /**
     * 送っている途中なら、もう書き換えられない。Express の既定のエラーハンドラに渡して、接続を切らせる
     */
    return next(err)
  }

  const bodyParseError = convertBodyParseErrorToApiError(err)
  if (bodyParseError !== undefined) {
    return sendError(req, res, bodyParseError)
  }

  if (err instanceof RequestSchemaMismatchError) {
    logger.warn("Request validation error", {
      issues: err.zodError.issues,
      method: req.method,
      path: req.path,
    })
    const errorResponse: ErrorResponse = {
      error: "Invalid request",
      status_code: 400,
    }
    return res.status(400).json(errorResponse)
  }

  if (err instanceof ResponseSchemaMismatchError) {
    logger.error("Response schema mismatch", err, {
      issues: err.zodError.issues,
      method: req.method,
      path: req.path,
    })
    const errorResponse: ErrorResponse = {
      error: "Internal Server Error",
      status_code: 500,
    }
    return res.status(500).json(errorResponse)
  }

  /**
   * Service が外部 API のレスポンスを Zod で検証して投げる素の ZodError も、ここで 500 にする
   */
  logger.error(
    "Unhandled exception",
    err instanceof Error ? err : new Error(String(err)),
    {
      method: req.method,
      path: req.path,
    }
  )

  const errorResponse: ErrorResponse = {
    error: "Internal Server Error",
    status_code: 500,
  }
  res.status(500).json(errorResponse)
}
