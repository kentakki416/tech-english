import { Router } from "express"

import { GrammarAnswerController } from "../controller/grammar-progress/answer"
import { GrammarCompleteController } from "../controller/grammar-progress/complete"
import { GrammarProgressListController } from "../controller/grammar-progress/list"
import { GrammarSectionProgressController } from "../controller/grammar-progress/section"

type GrammarProgressRouterControllers = {
  answer?: GrammarAnswerController
  complete?: GrammarCompleteController
  list?: GrammarProgressListController
  section?: GrammarSectionProgressController
}

/**
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const grammarProgressRouter = (controllers: GrammarProgressRouterControllers): Router => {
  const router = Router()

  if (controllers.list) {
    const controller = controllers.list
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.section) {
    const controller = controllers.section
    router.get("/sections/:section_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.answer) {
    const controller = controllers.answer
    router.post("/sections/:section_key/answers", async (req, res) => controller.execute(req, res))
  }

  if (controllers.complete) {
    const controller = controllers.complete
    router.post("/sections/:section_key/complete", async (req, res) => controller.execute(req, res))
  }

  return router
}
