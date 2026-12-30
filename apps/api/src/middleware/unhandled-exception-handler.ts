import { NextFunction, Request, Response } from "express"

import { ErrorResponse } from "@repo/api-schema"
import { ApiError, badRequestError, payloadTooLargeError, unsupportedMediaTypeError } from "@repo/errors"
import { logger } from "@repo/logger"

import { extractOriginalRequestPath } from "../lib/extract-original-request-path"
import { RequestSchemaMismatchError, ResponseSchemaMismatchError } from "../lib/parse-schema"
import { sendError } from "../lib/send-error"

/**
 * body の読み取り（express.json() など）が投げた、送り手の誤りによるエラーを ApiError にして返す。上限より大きい body は 413、
 * 対応しない charset・Content-Encoding は 415、それ以外（JSON として読めない・壊れた gzip など）は 400 にし、当たらないエラーは undefined を返す
 */
const convertBodyReadErrorToApiError = (err: unknown): ApiError | undefined => {
  if (typeof err !== "object" || err === null || !("expose" in err) || !("status" in err)) {
    return undefined
  }
  /**
   * body-parser は http-errors で作ったエラーを投げ、4xx には expose: true を付ける（壊れた gzip のように type の無いものもある）。
   * Stripe の StripeError などは expose と status を持たない（statusCode を持つ）ので、ここでは拾わず 500 にする
   */
  if (err.expose !== true || typeof err.status !== "number" || err.status < 400 || err.status >= 500) {
    return undefined
  }
  if (err.status === 413) {
    return payloadTooLargeError("Request body too large")
  }
  if (err.status === 415) {
    return unsupportedMediaTypeError("Unsupported request body encoding")
  }
  return badRequestError("Invalid request body")
}

/**
 * Controller・middleware が投げた、業務エラー（Result 型で返すもの）以外の例外（DB の障害など）を受けてレスポンスにする middleware。
 * body を読めないものは 400・413・415、リクエストのスキーマ違反は 400（いずれも warn）、レスポンスのスキーマ違反とそれ以外は 500（error）を返す。
 * レスポンスを送り始めた後は error のログを残し、送っている途中なら Express の既定のエラーハンドラに渡す
 */
export const unhandledExceptionHandler = (err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    logger.error(
      "Unhandled exception after the response started",
      err instanceof Error ? err : new Error(String(err)),
      {
        method: req.method,
        path: extractOriginalRequestPath(req),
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

  const bodyReadError = convertBodyReadErrorToApiError(err)
  if (bodyReadError !== undefined) {
    return sendError(req, res, bodyReadError)
  }

  if (err instanceof RequestSchemaMismatchError) {
    logger.warn("Request validation error", {
      issues: err.zodError.issues,
      method: req.method,
      path: extractOriginalRequestPath(req),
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
      path: extractOriginalRequestPath(req),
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
      path: extractOriginalRequestPath(req),
    }
  )

  const errorResponse: ErrorResponse = {
    error: "Internal Server Error",
    status_code: 500,
  }
  res.status(500).json(errorResponse)
}
