import { Router } from "express"

import { GrammarCatalogController } from "../controller/grammar/catalog"
import { GrammarSectionController } from "../controller/grammar/section"
import { GrammarTestController } from "../controller/grammar/test"

type GrammarRouterControllers = {
  catalog?: GrammarCatalogController
  section?: GrammarSectionController
  test?: GrammarTestController
}

/**
 * 文法の教材（目次・節・章末テスト）を読む API の router を作る。渡された Controller のルートだけを登録する。
 * 公開（PUBLIC_PATHS に入れる）。token が無くても通るので、中身を読む GET だけを置く（自分の進みの記録は /api/grammar-progress）
 */
export const createGrammarRouter = (controllers: GrammarRouterControllers): Router => {
  const router = Router()

  if (controllers.catalog) {
    const controller = controllers.catalog
    router.get("/", async (req, res) => controller.execute(req, res))
  }

  if (controllers.section) {
    const controller = controllers.section
    router.get("/sections/:section_key", async (req, res) => controller.execute(req, res))
  }

  if (controllers.test) {
    const controller = controllers.test
    router.get("/tests/:chapter_key", async (req, res) => controller.execute(req, res))
  }

  return router
}
