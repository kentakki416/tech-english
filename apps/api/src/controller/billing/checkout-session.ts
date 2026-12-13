import { Response } from "express"

import { createCheckoutSessionRequestSchema, createCheckoutSessionResponseSchema } from "@repo/api-schema"

import type { IStripeBillingClient } from "../../client/stripe-billing"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { StripeCustomerRepository, TransactionRunner, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

export class BillingCheckoutSessionController {
  constructor(
    private _stripeCustomerRepository: StripeCustomerRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _deps: { frontendUrl: string, promoProUntil: Date | null, stripeBillingClient: IStripeBillingClient | null },
  ) {}

  /**
   * 月額か年額の申し込み（Stripe Checkout）を始め、Checkout の画面の URL と、年額の無料体験を付けたか・その体験の終わりを返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(createCheckoutSessionRequestSchema, req.body)

    const result = await service.billing.createCheckoutSession(
      req.userId!,
      { interval: body.interval },
      {
        stripeCustomerRepository: this._stripeCustomerRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { ...this._deps, now: new Date() },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { hasTrial, trialEndsAt, url } = result.value
    const response = parseResponse(createCheckoutSessionResponseSchema, {
      has_trial: hasTrial,
      trial_ends_at: trialEndsAt === null ? null : trialEndsAt.toISOString(),
      url,
    })
    return res.status(200).json(response)
  }
}
