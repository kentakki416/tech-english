import { Request, Response } from "express"

import { adminAuthRefreshRequestSchema, adminAuthRefreshResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { adminRefreshVerifier, adminTokenGenerators } from "../../../lib/admin-jwt"
import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { AdminRepository, RefreshTokenRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminAuthRefreshController {
  constructor(private _repo: { refreshTokenRepository: RefreshTokenRepository; tokenOwnerRepository: AdminRepository }) {}

  /**
   * admin の refresh token を、新しい access token・refresh token に取り替えて返す。検証できない・失効した token と、`admins` テーブルから消された admin の token は 401 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AdminAuthRefreshController: Rotating refresh token")

    const { refresh_token: refreshToken } = parseRequest(adminAuthRefreshRequestSchema, req.body)

    const result = await service.auth.refreshTokens(
      { refreshToken },
      this._repo,
      { refreshVerifier: adminRefreshVerifier, tokenGenerators: adminTokenGenerators },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(adminAuthRefreshResponseSchema, {
      access_token: result.value.accessToken,
      refresh_token: result.value.refreshToken,
    })

    return res.status(200).json(response)
  }
}
