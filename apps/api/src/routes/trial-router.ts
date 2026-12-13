import { Router } from "express"

import { TrialGradeController } from "../controller/trial/grade"
import { TrialPassageController } from "../controller/trial/passage"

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
