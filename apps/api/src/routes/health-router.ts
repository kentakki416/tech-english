import { Router } from "express"

import { HealthLivenessController } from "../controller/health/liveness"
import { HealthReadinessController } from "../controller/health/readiness"

type HealthRouterControllers = {
  liveness?: HealthLivenessController
  readiness?: HealthReadinessController
}

/**
 * 死活監視（liveness）と、DB・Redis に繋がるかの確認（readiness）の API の router を作る。渡された Controller のルートだけを登録する
 */
export const createHealthRouter = (controllers: HealthRouterControllers): Router => {
  const router = Router()

  if (controllers.liveness) {
    const controller = controllers.liveness
    router.get("/", (req, res) => controller.execute(req, res))
  }

  if (controllers.readiness) {
    const controller = controllers.readiness
    router.get("/ready", async (req, res) => controller.execute(req, res))
  }

  return router
}
