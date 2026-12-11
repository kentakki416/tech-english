import { Router } from "express"

import { MemoCreateController } from "../controller/memo/create"
import { MemoDeleteController } from "../controller/memo/delete"
import { MemoDetailController } from "../controller/memo/detail"
import { MemoListController } from "../controller/memo/list"
import { MemoUpdateController } from "../controller/memo/update"

type MemoRouterControllers = {
  create?: MemoCreateController
  delete?: MemoDeleteController
  detail?: MemoDetailController
  list?: MemoListController
  update?: MemoUpdateController
}

/**
 * メモの API（一覧・詳細・作成・更新・削除）の router を作る。渡された Controller のルートだけを登録する
 */
export const createMemoRouter = (controllers: MemoRouterControllers): Router => {
  const router = Router()

  if (controllers.list) {
    const controller = controllers.list
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.detail) {
    const controller = controllers.detail
    router.get("/:id", async (req, res) => controller.execute(req, res))
  }

  if (controllers.create) {
    const controller = controllers.create
    router.post("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.update) {
    const controller = controllers.update
    router.put("/:id", async (req, res) => controller.execute(req, res))
  }

  if (controllers.delete) {
    const controller = controllers.delete
    router.delete("/:id", async (req, res) => controller.execute(req, res))
  }

  return router
}
