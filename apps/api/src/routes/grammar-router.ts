import { Router } from "express"

import { GrammarCatalogController } from "../controller/grammar/catalog"
import { GrammarSectionController } from "../controller/grammar/section"
import { GrammarTestController } from "../controller/grammar/test"

type GrammarRouterControllers = {
  catalog?: GrammarCatalogController
  section?: GrammarSectionController
  test?: GrammarTestController
}

export const grammarRouter = (controllers: GrammarRouterControllers): Router => {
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
