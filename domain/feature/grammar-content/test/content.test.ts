import { existsSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog, findGrammarIllustrationIssues } from "../src/builder/build-grammar-catalog"
import { readContentFiles, readIllustrationSizes, WEB_PUBLIC_DIR } from "../src/builder/read-content-files"

describe("content/", () => {
  describe("正常系", () => {
    it("挿絵を探す web の public のディレクトリがある", () => {
      expect(existsSync(WEB_PUBLIC_DIR)).toBe(true)
    })

    it("すべての教材が検査を通り、挿絵のファイルがあって 150KB 以下", () => {
      const { catalog, issues } = buildGrammarCatalog({ files: readContentFiles(path.join(__dirname, "../content")) })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      expect(catalog?.parts.length).toBeGreaterThan(0)
      if (!catalog) return
      expect(findGrammarIllustrationIssues({ catalog, illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR) })).toEqual([])
    })
  })
})
