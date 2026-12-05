import { GrammarCatalogController } from "../../../src/controller/grammar/catalog"
import { GrammarSectionController } from "../../../src/controller/grammar/section"
import { GrammarTestController } from "../../../src/controller/grammar/test"
import { PackageGrammarContentRepository } from "../../../src/repository/content/grammar-content-repository"
import { grammarRouter } from "../../../src/routes/grammar-router"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { attachUnhandledExceptionHandler, createTestApp } from "../helper"

/**
 * 本物の authMiddleware の後に、fixture のカタログ（下書きは出さない）を読む文法の中身の router を置く
 */
export const createGrammarTestApp = () => {
  const grammarContentRepository = new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false })
  const app = createTestApp()
  app.use(
    "/api/grammar",
    grammarRouter({
      catalog: new GrammarCatalogController(grammarContentRepository),
      section: new GrammarSectionController(grammarContentRepository),
      test: new GrammarTestController(grammarContentRepository),
    }),
  )
  attachUnhandledExceptionHandler(app)
  return app
}

export const ANSWER_KEYS = ["accepted", "answer", "answers", "explanation_ja", "mistake_ja"]
