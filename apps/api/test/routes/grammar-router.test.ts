import { GrammarCatalogController } from "../../src/controller/grammar/catalog"
import { GrammarSectionController } from "../../src/controller/grammar/section"
import { GrammarTestController } from "../../src/controller/grammar/test"
import { PackageGrammarContentRepository } from "../../src/repository/content/grammar-content-repository"
import { createGrammarRouter } from "../../src/routes/grammar-router"
import { buildGrammarCatalogFixture } from "../fixture/grammar-catalog"

describe("createGrammarRouter", () => {
  describe("正常系", () => {
    it("PUBLIC_PATHS で token が無くても通るので、GET のルートだけを登録する", () => {
      const grammarContentRepository = new PackageGrammarContentRepository({ catalog: buildGrammarCatalogFixture(), includeDrafts: false })
      /**
       * router が受ける controller を全部渡す（キーを足すと型エラーになり、足したルートもここで確かめることになる）
       */
      const controllers: Required<Parameters<typeof createGrammarRouter>[0]> = {
        catalog: new GrammarCatalogController(grammarContentRepository),
        section: new GrammarSectionController(grammarContentRepository),
        test: new GrammarTestController(grammarContentRepository),
      }
      const router = createGrammarRouter(controllers)

      const routes = router.stack.map((layer) => ({ methods: layer.route?.stack.map((handler) => handler.method), path: layer.route?.path }))

      expect(routes).toEqual([
        { methods: ["get"], path: "/" },
        { methods: ["get"], path: "/sections/:section_key" },
        { methods: ["get"], path: "/tests/:chapter_key" },
      ])
    })
  })
})
