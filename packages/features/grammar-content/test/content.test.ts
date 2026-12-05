import { existsSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { readContentFiles, readIllustrationSizes, WEB_PUBLIC_DIR } from "../src/builder/read-content-files"

describe("content/", () => {
  describe("正常系", () => {
    it("挿絵を探す web の public のディレクトリがある", () => {
      expect(existsSync(WEB_PUBLIC_DIR)).toBe(true)
    })

    it("すべての教材が検査を通る", () => {
      const { catalog, issues } = buildGrammarCatalog({
        files: readContentFiles(path.join(__dirname, "../content")),
        illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR),
      })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      expect(catalog?.parts.length).toBeGreaterThan(0)
    })
  })
})
