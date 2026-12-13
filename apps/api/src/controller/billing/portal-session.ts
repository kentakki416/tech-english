import { Response } from "express"

import { createPortalSessionResponseSchema } from "@repo/api-schema"

import type { IStripeBillingClient } from "../../client/stripe-billing"
import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { StripeCustomerRepository } from "../../repository"
import * as service from "../../service"

export class BillingPortalSessionController {
  constructor(
    private _stripeCustomerRepository: StripeCustomerRepository,
    private _deps: { frontendUrl: string, stripeBillingClient: IStripeBillingClient | null },
  ) {}

  /**
   * 支払いの管理（Stripe Customer Portal。解約・カードの変更）を開き、その画面の URL を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.billing.createPortalSession(
      req.userId!,
      { stripeCustomerRepository: this._stripeCustomerRepository },
      this._deps,
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createPortalSessionResponseSchema, { url: result.value.url })
    return res.status(200).json(response)
  }
}
