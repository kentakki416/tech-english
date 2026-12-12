import path from "node:path"

import { buildStarterVocabularyCatalog } from "../src/builder/build-starter-vocabulary-catalog"
import { readContentFiles } from "../src/builder/read-content-files"

describe("content/", () => {
  describe("正常系", () => {
    it("すべての分野のファイルが検査を通り、300 語以上ある", () => {
      const { catalog, issues } = buildStarterVocabularyCatalog({ files: readContentFiles(path.join(__dirname, "../content")) })

      expect(issues.filter((issue) => issue.level === "error")).toEqual([])
      expect(catalog?.entries.length).toBeGreaterThanOrEqual(300)
    })
  })
})
