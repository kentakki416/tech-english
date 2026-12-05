import { getGrammarSection } from "../../../src/service/grammar-content-service"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { createMockGrammarContentRepository } from "../../fixture/grammar-content-repository-mock"

describe("getGrammarSection", () => {
  describe("正常系", () => {
    it("Repository の節を ok で返す", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()
      const section = buildGrammarCatalogFixture().parts[0].chapters[0].sections[0]
      grammarContentRepository.findSection.mockResolvedValue(section)

      const result = await getGrammarSection("alpha.one", { grammarContentRepository })

      expect(result).toEqual({ ok: true, value: section })
      expect(grammarContentRepository.findSection).toHaveBeenCalledWith("alpha.one")
    })
  })

  describe("異常系", () => {
    it("節が無ければ NOT_FOUND（404）", async () => {
      const grammarContentRepository = createMockGrammarContentRepository()

      const result = await getGrammarSection("alpha.nothing", { grammarContentRepository })

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.error.statusCode).toBe(404)
        expect(result.error.type).toBe("NOT_FOUND")
      }
    })
  })
})
