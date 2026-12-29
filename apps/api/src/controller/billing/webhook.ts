import { Request, Response } from "express"

import { receiveStripeWebhookResponseSchema } from "@repo/api-schema"
import { badRequestError } from "@repo/errors"

import type { IStripeBillingClient } from "../../client/stripe-billing"
import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import {
  StripeCustomerRepository,
  StripeWebhookEventRepository,
  TransactionRunner,
  UserPlanChangeRepository,
  UserRepository,
  UserSubscriptionRepository,
} from "../../repository"
import * as service from "../../service"

export class BillingWebhookController {
  constructor(
    private _repo: {
      stripeCustomerRepository: StripeCustomerRepository
      stripeWebhookEventRepository: StripeWebhookEventRepository
      transactionRunner: TransactionRunner
      userPlanChangeRepository: UserPlanChangeRepository
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
    },
    private _deps: { stripeBillingClient: IStripeBillingClient | null },
  ) {}

  /**
   * Stripe の webhook を受け、署名を確かめてから利用者の購読を Stripe の今の状態に書き換え、200 を返す。
   * body は express.raw() で受けた生の Buffer（署名の検証に要る）
   */
  public async execute(req: Request, res: Response) {
    /**
     * Content-Type が JSON でないと express.raw() が body を読まないので、署名を確かめられない
     */
    if (!Buffer.isBuffer(req.body)) {
      return sendError(req, res, badRequestError("Webhook body must be raw JSON"))
    }
    const signature = req.headers["stripe-signature"]

    const result = await service.billing.handleStripeWebhook(
      { payload: req.body, signature: typeof signature === "string" ? signature : undefined },
      this._repo,
      { getNow: () => new Date(), stripeBillingClient: this._deps.stripeBillingClient },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(200).json(parseResponse(receiveStripeWebhookResponseSchema, { received: true }))
  }
}
