import { Request, Response } from "express"

import { adminAuthLogoutRequestSchema, adminAuthLogoutResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { adminRefreshVerifier } from "../../../lib/admin-jwt"
import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { RefreshTokenRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminAuthLogoutController {
  constructor(private _repo: { refreshTokenRepository: RefreshTokenRepository }) {}

  /**
   * admin の refresh token を失効させる。検証できない token でも 200 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AdminAuthLogoutController: Logging out")

    const { refresh_token: refreshToken } = parseRequest(adminAuthLogoutRequestSchema, req.body)

    const result = await service.auth.logout(
      { refreshToken },
      this._repo,
      { refreshVerifier: adminRefreshVerifier },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(200).json(parseResponse(adminAuthLogoutResponseSchema, { message: "OK" }))
  }
}
