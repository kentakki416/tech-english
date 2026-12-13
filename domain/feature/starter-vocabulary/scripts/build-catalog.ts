import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

import { buildStarterVocabularyCatalog, summarizeStarterVocabularyCatalog } from "../src/builder/build-starter-vocabulary-catalog"
import { formatContentIssue } from "../src/builder/content-issue"
import { readContentFiles } from "../src/builder/read-content-files"

const PACKAGE_DIR = path.join(__dirname, "..")

/**
 * 教材を検査してエラー・注意を出力し、エラーが無ければ集計を出して dist/catalog.json に書く。
 * --check ならファイルは書かない。エラーがあれば終了コードを 1 にする
 */
const buildCatalogJson = (): void => {
  const { catalog, issues } = buildStarterVocabularyCatalog({ files: readContentFiles(path.join(PACKAGE_DIR, "content")) })
  issues.forEach((issue) => (issue.level === "error" ? console.error : console.warn)(formatContentIssue(issue)))
  if (!catalog) {
    process.exitCode = 1
    return
  }
  process.stdout.write(`${summarizeStarterVocabularyCatalog(catalog)}\n`)
  if (process.argv.includes("--check")) return
  mkdirSync(path.join(PACKAGE_DIR, "dist"), { recursive: true })
  writeFileSync(path.join(PACKAGE_DIR, "dist/catalog.json"), JSON.stringify(catalog))
}

buildCatalogJson()
