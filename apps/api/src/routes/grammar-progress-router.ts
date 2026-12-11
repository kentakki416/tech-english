import { Router } from "express"

import { GrammarAnswerController } from "../controller/grammar-progress/answer"
import { GrammarCompleteController } from "../controller/grammar-progress/complete"
import { GrammarProgressListController } from "../controller/grammar-progress/list"
import { GrammarSectionProgressController } from "../controller/grammar-progress/section"
import { GrammarTestGetController } from "../controller/grammar-progress/test-get"
import { GrammarTestSubmitController } from "../controller/grammar-progress/test-submit"

type GrammarProgressRouterControllers = {
  answer?: GrammarAnswerController
  complete?: GrammarCompleteController
  list?: GrammarProgressListController
  section?: GrammarSectionProgressController
  testGet?: GrammarTestGetController
  testSubmit?: GrammarTestSubmitController
}

/**
 * 文法の進みの API（進みの一覧・節の進み・確認問題への答え・節の完了・章末テストの成績と提出）の router を作る。渡された Controller のルートだけを登録する。
 * 認証必須（PUBLIC_PATHS に入れない）
 */
export const createGrammarProgressRouter = (controllers: GrammarProgressRouterControllers): Router => {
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

  if (controllers.testGet) {
    const controller = controllers.testGet
    router.get("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.testSubmit) {
    const controller = controllers.testSubmit
    router.post("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }

  return router
}
