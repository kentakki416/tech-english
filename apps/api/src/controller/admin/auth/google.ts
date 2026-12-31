import { Request, Response } from "express"

import { adminAuthGoogleRequestSchema, adminAuthGoogleResponseSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import { IGoogleOAuthClient } from "../../../client/google-oauth"
import { adminTokenGenerators } from "../../../lib/admin-jwt"
import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { AdminRepository, RefreshTokenRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminAuthGoogleController {
  constructor(
    private _repo: { adminRepository: AdminRepository; refreshTokenRepository: RefreshTokenRepository },
    private _deps: { googleOAuthClient: IGoogleOAuthClient },
  ) {}

  /**
   * Google の認可コードで admin としてログインし、admin の access token・refresh token と admin の情報を返す。
   * Google が code を拒んだとき（期限切れ・使用済み・不正な code）は 401、email が Google で未確認か、`admins` テーブルに無ければ 403 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AdminAuthGoogleController: Verifying Google authorization code")

    const { code, redirect_uri: redirectUri } = parseRequest(adminAuthGoogleRequestSchema, req.body)

    const result = await service.adminAuth.authenticateAdminWithGoogle(
      { code, redirectUri },
      this._repo,
      { ...this._deps, tokenGenerators: adminTokenGenerators },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { accessToken, admin, refreshToken } = result.value

    const response = parseResponse(adminAuthGoogleResponseSchema, {
      access_token: accessToken,
      admin: {
        id: admin.id,
        avatar_url: admin.avatarUrl,
        email: admin.email,
        name: admin.name,
      },
      refresh_token: refreshToken,
    })

    return res.status(200).json(response)
  }
}
