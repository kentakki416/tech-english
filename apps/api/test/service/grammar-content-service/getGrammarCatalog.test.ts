import { getGrammarCatalog } from "../../../src/service/grammar-content-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"

describe("getGrammarCatalog", () => {
  describe("正常系", () => {
    it("Repository のカタログを ok で返す", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()
      const catalog = buildGrammarCatalogFixture()
      grammarContentRepository.getCatalog.mockResolvedValue(catalog)

      expect(await getGrammarCatalog({ grammarContentRepository })).toEqual({ ok: true, value: catalog })
    })
  })

  describe("異常系", () => {
    it("Repository の例外は伝播する", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()
      grammarContentRepository.getCatalog.mockRejectedValue(new Error("catalog broken"))

      await expect(getGrammarCatalog({ grammarContentRepository })).rejects.toThrow()
    })
  })
})
