import { readFileSync } from "node:fs"
import path from "node:path"

import type { GrammarCatalog } from "@repo/domain"

/**
 * build（`scripts/build-catalog.ts`）が検査を通した JSON を読むので、ここでは検査しない。
 * 呼ぶたびにファイルを読むので、呼ぶ側が起動時に 1 回だけ呼ぶ
 */
export const loadGrammarCatalog = (): GrammarCatalog =>
  JSON.parse(readFileSync(path.join(__dirname, "catalog.json"), "utf8")) as GrammarCatalog
