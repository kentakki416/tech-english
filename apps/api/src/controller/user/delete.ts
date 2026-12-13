import { Response } from "express"

import { deleteUserRequestSchema } from "@repo/api-schema"
import { logger } from "@repo/logger"

import type { IStripeBillingClient } from "../../client/stripe-billing"
import { verifyRefreshToken } from "../../lib/jwt"
import { parseRequest } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { RefreshTokenRepository, StripeCustomerRepository, TransactionRunner, UserRepository } from "../../repository"
import * as service from "../../service"

export class UserDeleteController {
  constructor(
    private _userRepository: UserRepository,
    private _refreshTokenRepository: RefreshTokenRepository,
    private _stripeCustomerRepository: StripeCustomerRepository,
    private _transactionRunner: TransactionRunner,
    private _stripeBillingClient: IStripeBillingClient | null,
  ) {}

  /**
   * ログイン中のユーザーを退会させ（Stripe の購読を即時に解約してからユーザーを消す）、送られた本人の refresh token を失効させて 204 を返す。
   * 既に居ないユーザーでも 204 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    logger.info("UserDeleteController: Deleting authenticated user", {
      requestedUserId: req.userId,
    })

    const { refresh_token: refreshToken } = parseRequest(deleteUserRequestSchema, req.body)

    const result = await service.user.deleteUser(
      req.userId!,
      { refreshToken },
      {
        refreshTokenRepository: this._refreshTokenRepository,
        stripeCustomerRepository: this._stripeCustomerRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
      },
      (token) => {
        const payload = verifyRefreshToken(token)
        return payload ? { jti: payload.jti, userId: payload.userId } : null
      },
      { stripeBillingClient: this._stripeBillingClient },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(204).end()
  }
}
