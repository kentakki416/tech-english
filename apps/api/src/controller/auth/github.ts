import { Request, Response } from "express"

import { authGitHubRequestSchema, authGitHubResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { IGitHubOAuthClient } from "../../client/github-oauth"
import { userTokenGenerators } from "../../lib/jwt"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthAccountRepository, RefreshTokenRepository, type TransactionRunner, UserRepository } from "../../repository"
import * as service from "../../service"

export class AuthGitHubController {
  constructor(
    private _repo: {
      authAccountRepository: AuthAccountRepository
      refreshTokenRepository: RefreshTokenRepository
      transactionRunner: TransactionRunner
      userRepository: UserRepository
    },
    private _deps: { eventTracker: EventTracker; gitHubOAuthClient: IGitHubOAuthClient },
  ) {}

  /**
   * GitHub の認可コードでログインし、user_logged_in を送って、access token・refresh token とユーザーの情報を返す。初めての GitHub アカウントならユーザーを作り（is_new_user が true）、既にあれば表示名とアイコンを GitHub の今の値にする。認可コードが不正なら 401 を返す
   */
  public async execute(req: Request, res: Response) {
    logger.info("AuthGitHubController: Verifying GitHub authorization code")

    const {
      code,
      code_verifier: codeVerifier,
      redirect_uri: redirectUri,
      timezone,
    } = parseRequest(authGitHubRequestSchema, req.body)

    const result = await service.auth.authenticateWithGitHub(
      { code, codeVerifier, redirectUri, timezone },
      this._repo,
      { ...this._deps, tokenGenerators: userTokenGenerators },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { accessToken, isNewUser, refreshToken, user } = result.value

    const response = parseResponse(authGitHubResponseSchema, {
      access_token: accessToken,
      is_new_user: isNewUser,
      refresh_token: refreshToken,
      user: {
        id: user.id,
        avatar_url: user.avatarUrl,
        email: user.email,
        name: user.name,
        timezone: user.timezone,
        created_at: user.createdAt.toISOString(),
      },
    })

    return res.status(200).json(response)
  }
}
