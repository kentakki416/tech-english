import { readFileSync, statSync } from "node:fs"
import path from "node:path"

import { buildJumpTable } from "../src/jump-table"
import { buildExportTargets, JUMP_TABLE_FILE, LUMI_OUTPUT_DIR } from "../src/targets"

const outputDir = path.resolve(__dirname, "../../..", LUMI_OUTPUT_DIR)

describe("リポジトリに入れた書き出しのファイル", () => {
  describe("正常系", () => {
    it.each(buildExportTargets())("$file があり、上限を超えない", (target) => {
      const { size } = statSync(path.join(outputDir, target.file))
      expect(size).toBeGreaterThan(0)
      expect(size).toBeLessThanOrEqual(target.maxBytes)
    })

    it("コマの表がコードの表と一致する（書き出し直し忘れを止める）", () => {
      const written = JSON.parse(readFileSync(path.join(outputDir, JUMP_TABLE_FILE), "utf8"))
      expect(written).toEqual(buildJumpTable())
    })
  })
})
