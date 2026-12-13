import { Express, Router } from "express"

import { TrialGradeController } from "../controller/trial/grade"
import { TrialPassageController } from "../controller/trial/passage"
import { trialRateLimiter } from "../middleware/rate-limit"

type TrialRouterControllers = {
  grade?: TrialGradeController
  passage?: TrialPassageController
}

/**
 * ログインせずに 1 問試す API（試せる問題を読む・採点する）の router を作る。渡された Controller のルートだけを登録する。
 * 公開（PUBLIC_PATHS に入れる）。token が無くても通るので、何も保存しない操作だけを置く
 */
export const trialRouter = (controllers: TrialRouterControllers): Router => {
  const router = Router()

  if (controllers.passage) {
    const controller = controllers.passage
    router.get("/passage", async (req, res) => controller.execute(req, res))
  }

  if (controllers.grade) {
    const controller = controllers.grade
    router.post("/passage/:id/grade", async (req, res) => controller.execute(req, res))
  }

  return router
}

/**
 * ログインせずに試す API の router を `/api/trial` に mount し、router より前に trialRateLimiter を掛ける
 */
export const mountTrialApi = (app: Express, router: Router): void => {
  app.use("/api/trial", trialRateLimiter, router)
}
