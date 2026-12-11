import { Router } from "express"

import { PathCelebrateController } from "../controller/path/celebrate"
import { PathGetController } from "../controller/path/get"

type PathRouterControllers = {
  celebrate?: PathCelebrateController
  get?: PathGetController
}

/**
 * 学習パスの API（取得・埋めたマスの演出を見たことの記録）の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const createPathRouter = (controllers: PathRouterControllers): Router => {
  const router = Router()

  if (controllers.get) {
    const controller = controllers.get
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.celebrate) {
    const controller = controllers.celebrate
    router.post("/celebrations", async (req, res) => controller.execute(req, res))
  }

  return router
}
