import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { formatContentIssue } from "../src/builder/content-issue"
import { readContentFiles, readIllustrationSizes } from "../src/builder/read-content-files"
import { summarizeGrammarCatalog } from "../src/builder/summarize-grammar-catalog"

const PACKAGE_DIR = path.join(__dirname, "..")

/**
 * 挿絵は web が配信するので、ファイルの有無と大きさ（品質ゲートの G7）は web の public で見る
 */
const WEB_PUBLIC_DIR = path.join(PACKAGE_DIR, "../../apps/web/public")

const runBuild = (): void => {
  const isCheckOnly = process.argv.includes("--check")
  const { catalog, issues } = buildGrammarCatalog({
    files: readContentFiles(path.join(PACKAGE_DIR, "content")),
    illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR),
  })
  issues.forEach((issue) => (issue.level === "error" ? console.error : console.warn)(formatContentIssue(issue)))
  if (!catalog) {
    process.exitCode = 1
    return
  }
  process.stdout.write(`${summarizeGrammarCatalog(catalog)}\n`)
  if (isCheckOnly) return
  mkdirSync(path.join(PACKAGE_DIR, "dist"), { recursive: true })
  writeFileSync(path.join(PACKAGE_DIR, "dist/catalog.json"), JSON.stringify(catalog))
}

runBuild()
