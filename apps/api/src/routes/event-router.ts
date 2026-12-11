import { Router } from "express"

import { EventCreateController } from "../controller/event/create"

type EventRouterControllers = {
  create?: EventCreateController
}

/**
 * web から行動イベントを受け取る API の router を作る。渡された Controller のルートだけを登録する
 */
export const createEventRouter = (controllers: EventRouterControllers): Router => {
  const router = Router()

  if (controllers.create) {
    const controller = controllers.create
    router.post("/", async (req, res) => controller.execute(req, res))
  }

  return router
}
