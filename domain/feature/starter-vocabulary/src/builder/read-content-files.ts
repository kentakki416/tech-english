import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"

import type { ContentFiles } from "./build-starter-vocabulary-catalog"

/**
 * 教材のディレクトリの直下のファイルを読み、ファイル名ごとの中身にする
 */
export const readContentFiles = (contentDir: string): ContentFiles =>
  new Map(
    readdirSync(contentDir, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => [entry.name, readFileSync(path.join(contentDir, entry.name), "utf8")]),
  )
