import { Router } from "express"

import { AttemptAudioController } from "../controller/attempt/audio"
import { AttemptDetailController } from "../controller/attempt/detail"
import { AttemptInProgressListController } from "../controller/attempt/in-progress"
import { AttemptSubmitController } from "../controller/attempt/submit"

type AttemptRouterControllers = {
  audio?: AttemptAudioController
  detail?: AttemptDetailController
  inProgress?: AttemptInProgressListController
  submit?: AttemptSubmitController
}

/**
 * 挑戦の API（挑戦中の一覧・詳細・読み上げの音声・提出）の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const createAttemptRouter = (controllers: AttemptRouterControllers): Router => {
  const router = Router()

  /**
   * /:id より前に登録する。後に置くと /:id に一致し、id の検証で 400 になる
   */
  if (controllers.inProgress) {
    const controller = controllers.inProgress
    router.get("/in-progress", async (req, res) => controller.execute(req, res))
  }

  if (controllers.detail) {
    const controller = controllers.detail
    router.get("/:id", async (req, res) => controller.execute(req, res))
  }

  if (controllers.audio) {
    const controller = controllers.audio
    router.get("/:id/audio", async (req, res) => controller.execute(req, res))
  }

  if (controllers.submit) {
    const controller = controllers.submit
    router.post("/:id/submit", async (req, res) => controller.execute(req, res))
  }

  return router
}
