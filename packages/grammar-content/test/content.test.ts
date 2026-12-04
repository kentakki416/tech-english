import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { readContentFiles, readIllustrationSizes } from "../src/builder/read-content-files"

describe("content/", () => {
  describe("正常系", () => {
    it("すべての教材が検査を通る", () => {
      const { catalog, issues } = buildGrammarCatalog({
        files: readContentFiles(path.join(__dirname, "../content")),
        illustrationSizes: readIllustrationSizes(path.join(__dirname, "../../../apps/web/public")),
      })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      expect(catalog?.parts.length).toBeGreaterThan(0)
    })
  })
})
