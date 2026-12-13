import { Response } from "express"

import { getCheckoutSessionPathParamSchema, getCheckoutSessionResponseSchema } from "@repo/api-schema"

import type { IStripeBillingClient } from "../../client/stripe-billing"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { StripeCustomerRepository } from "../../repository"
import * as service from "../../service"

export class BillingGetCheckoutSessionController {
  constructor(
    private _stripeCustomerRepository: StripeCustomerRepository,
    private _deps: { stripeBillingClient: IStripeBillingClient | null },
  ) {}

  /**
   * 自分の完了した申し込み（Checkout Session）でできた購読（状態・支払いの期間の単位・請求の期間の終わり・体験の終わり）と、次の請求の金額を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getCheckoutSessionPathParamSchema, req.params)

    const result = await service.billing.getCompletedCheckoutSession(
      req.userId!,
      id,
      { stripeCustomerRepository: this._stripeCustomerRepository },
      this._deps,
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const subscription = result.value
    const response = parseResponse(getCheckoutSessionResponseSchema, {
      amount: subscription.amount,
      cancel_at_period_end: subscription.cancelAtPeriodEnd,
      currency: subscription.currency,
      current_period_ends_at: subscription.currentPeriodEnd.toISOString(),
      interval: subscription.interval,
      status: subscription.status,
      trial_ends_at: subscription.trialEnd === null ? null : subscription.trialEnd.toISOString(),
    })
    return res.status(200).json(response)
  }
}
