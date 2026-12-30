import { Request, Response } from "express"

import { authGoogleRequestSchema, authGoogleResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { IGoogleOAuthClient } from "../../client/google-oauth"
import { userTokenGenerators } from "../../lib/jwt"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthAccountRepository, RefreshTokenRepository, type TransactionRunner, UserRepository } from "../../repository"
import * as service from "../../service"

export class AuthGoogleController {
  constructor(
    private _repo: {
      authAccountRepository: AuthAccountRepository
      refreshTokenRepository: RefreshTokenRepository
      transactionRunner: TransactionRunner
      userRepository: UserRepository
    },
    private _deps: { eventTracker: EventTracker; googleOAuthClient: IGoogleOAuthClient },
  ) {}

  /**
   * Google の認可コードでログインし、user_logged_in を送って、access token・refresh token とユーザーの情報を返す。初めての Google アカウントならユーザーを作る（is_new_user が true）。
   * Google が code を拒んだとき（期限切れ・使用済み・不正な code）は 401 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AuthGoogleController: Verifying Google authorization code")

    const { code, redirect_uri: redirectUri } = parseRequest(authGoogleRequestSchema, req.body)

    const result = await service.auth.authenticateWithGoogle(
      { code, redirectUri },
      this._repo,
      { ...this._deps, tokenGenerators: userTokenGenerators },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { accessToken, isNewUser, refreshToken, user } = result.value

    const response = parseResponse(authGoogleResponseSchema, {
      access_token: accessToken,
      is_new_user: isNewUser,
      refresh_token: refreshToken,
      user: {
        avatar_url: user.avatarUrl,
        created_at: user.createdAt.toISOString(),
        email: user.email,
        id: user.id,
        name: user.name,
      },
    })

    return res.status(200).json(response)
  }
}
