import { Router } from "express"

import { AttemptStartController } from "../controller/attempt/start"
import { PassageDetailController } from "../controller/passage/detail"
import { PassageListController } from "../controller/passage/list"
import { PassageRandomController } from "../controller/passage/random"

type PassageRouterControllers = {
  detail?: PassageDetailController
  list?: PassageListController
  random?: PassageRandomController
  start?: AttemptStartController
}

/**
 * 問題の API（一覧・ランダムな 1 問・概要・挑戦を始める）の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const createPassageRouter = (controllers: PassageRouterControllers): Router => {
  const router = Router()

  if (controllers.list) {
    const controller = controllers.list
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  /**
   * GET /api/passage/random は /:id より先に登録する（"random" が :id に一致して 400 になるため）
   */
  if (controllers.random) {
    const controller = controllers.random
    router.get("/random", async (req, res) => controller.execute(req, res))
  }

  if (controllers.detail) {
    const controller = controllers.detail
    router.get("/:id", async (req, res) => controller.execute(req, res))
  }

  if (controllers.start) {
    const controller = controllers.start
    router.post("/:id/attempt", async (req, res) => controller.execute(req, res))
  }

  return router
}
