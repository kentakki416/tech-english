import { Request, Response } from "express"

import { authRefreshRequestSchema, authRefreshResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { userTokenGenerators, verifyRefreshToken } from "../../lib/jwt"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { RefreshTokenRepository, UserRepository } from "../../repository"
import * as service from "../../service"

export class AuthRefreshController {
  constructor(private _repo: { refreshTokenRepository: RefreshTokenRepository; tokenOwnerRepository: UserRepository }) {}

  /**
   * ユーザーの refresh token を、新しい access token・refresh token に取り替えて返す。検証できない・失効した token と、退会したユーザーの token は 401 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AuthRefreshController: Rotating refresh token")

    const { refresh_token: refreshToken } = parseRequest(authRefreshRequestSchema, req.body)

    const result = await service.auth.refreshTokens(
      { refreshToken },
      this._repo,
      { refreshVerifier: verifyRefreshToken, tokenGenerators: userTokenGenerators },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(authRefreshResponseSchema, {
      access_token: result.value.accessToken,
      refresh_token: result.value.refreshToken,
    })

    return res.status(200).json(response)
  }
}
