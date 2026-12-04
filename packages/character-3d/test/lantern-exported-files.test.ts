import { readFileSync, statSync } from "node:fs"
import path from "node:path"

import { buildLanternTable, buildLanternTargets, LANTERN_OUTPUT_DIR, LANTERN_TABLE_FILE } from "../src/lantern/lantern-targets"

const outputDir = path.resolve(__dirname, "../../..", LANTERN_OUTPUT_DIR)

describe("リポジトリに入れた蛍籠のファイル", () => {
  describe("正常系", () => {
    it.each(buildLanternTargets())("$file があり、上限を超えない", (target) => {
      const { size } = statSync(path.join(outputDir, target.file))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(target.maxBytes)
    })

    it("コマの表がコードの表と一致する（書き出し直し忘れを止める）", () => {
      const written = JSON.parse(readFileSync(path.join(outputDir, LANTERN_TABLE_FILE), "utf8"))
      expect(written).toEqual(buildLanternTable())
    })
  })
})
