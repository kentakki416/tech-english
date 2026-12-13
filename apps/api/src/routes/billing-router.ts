import { Router } from "express"

import { BillingCheckoutSessionController } from "../controller/billing/checkout-session"
import { BillingPortalSessionController } from "../controller/billing/portal-session"
import { BillingWebhookController } from "../controller/billing/webhook"

type BillingRouterControllers = {
  checkoutSession?: BillingCheckoutSessionController
  portalSession?: BillingPortalSessionController
  webhook?: BillingWebhookController
}

/**
 * 決済（Stripe）の API（申し込みの開始・支払いの管理・webhook）の router を作る。渡された Controller のルートだけを登録する
 */
export const billingRouter = (controllers: BillingRouterControllers): Router => {
  const router = Router()

  if (controllers.checkoutSession) {
    const controller = controllers.checkoutSession
    router.post("/checkout-session", async (req, res) => controller.execute(req, res))
  }

  if (controllers.portalSession) {
    const controller = controllers.portalSession
    router.post("/portal-session", async (req, res) => controller.execute(req, res))
  }

  if (controllers.webhook) {
    const controller = controllers.webhook
    router.post("/webhook", async (req, res) => controller.execute(req, res))
  }

  return router
}
