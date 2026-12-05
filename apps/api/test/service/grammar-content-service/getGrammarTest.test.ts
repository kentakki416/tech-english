import { getGrammarTest } from "../../../src/service/grammar-content-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"

describe("getGrammarTest", () => {
  describe("正常系", () => {
    it("Repository の章末テストを ok で返す", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()
      const test = buildGrammarCatalogFixture().parts[0].chapters[0].test
      grammarContentRepository.findTest.mockResolvedValue(test)

      const result = await getGrammarTest("alpha", { grammarContentRepository })

      expect(result).toEqual({ ok: true, value: test })
      expect(grammarContentRepository.findTest).toHaveBeenCalledWith("alpha")
    })
  })

  describe("異常系", () => {
    it("章末テストが無ければ NOT_FOUND（404）", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()

      const result = await getGrammarTest("nothing", { grammarContentRepository })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(404)
        expect(result.error.type).toBe("NOT_FOUND")
      }
    })
  })
})
