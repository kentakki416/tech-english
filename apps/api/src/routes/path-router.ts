import { Router } from "express"

import { PathCelebrateController } from "../controller/path/celebrate"
import { PathGetController } from "../controller/path/get"

type PathRouterControllers = {
  celebrate?: PathCelebrateController
  get?: PathGetController
}

/**
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const pathRouter = (controllers: PathRouterControllers): Router => {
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
