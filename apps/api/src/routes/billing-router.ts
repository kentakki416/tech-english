import { Express, Router } from "express"

import { STRIPE_WEBHOOK_PATH } from "../const"
import { BillingCheckoutSessionController } from "../controller/billing/checkout-session"
import { BillingGetCheckoutSessionController } from "../controller/billing/get-checkout-session"
import { BillingPortalSessionController } from "../controller/billing/portal-session"
import { BillingWebhookController } from "../controller/billing/webhook"

type BillingRouterControllers = {
  checkoutSession?: BillingCheckoutSessionController
  getCheckoutSession?: BillingGetCheckoutSessionController
  portalSession?: BillingPortalSessionController
}

/**
 * 決済（Stripe）の利用者の API（申し込みの開始・完了した申し込みの読み出し・支払いの管理）の router を作る。渡された Controller のルートだけを登録する
 */
export const billingRouter = (controllers: BillingRouterControllers): Router => {
  const router = Router()

  if (controllers.checkoutSession) {
    const controller = controllers.checkoutSession
    router.post("/checkout-session", async (req, res) => controller.execute(req, res))
  }

  if (controllers.getCheckoutSession) {
    const controller = controllers.getCheckoutSession
    router.get("/checkout-session/:id", async (req, res) => controller.execute(req, res))
  }

  if (controllers.portalSession) {
    const controller = controllers.portalSession
    router.post("/portal-session", async (req, res) => controller.execute(req, res))
  }

  return router
}

/**
 * Stripe の webhook の受け口を STRIPE_WEBHOOK_PATH に登録する
 */
export const mountStripeWebhook = (app: Express, controller: BillingWebhookController): void => {
  app.post(STRIPE_WEBHOOK_PATH, async (req, res) => controller.execute(req, res))
}
