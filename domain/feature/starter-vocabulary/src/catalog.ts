import { readFileSync } from "node:fs"
import path from "node:path"

import type { StarterVocabularyCatalog } from "@repo/domain"

/**
 * build が書いた最初の束（dist の catalog.json）を読んで返す。呼ぶたびにファイルを読み、中身は検査しない
 */
export const loadStarterVocabularyCatalog = (): StarterVocabularyCatalog =>
  /**
   * build（`scripts/build-catalog.ts`）が検査を通した JSON なので、ここでは検査しない
   */
  JSON.parse(readFileSync(path.join(__dirname, "catalog.json"), "utf8")) as StarterVocabularyCatalog
