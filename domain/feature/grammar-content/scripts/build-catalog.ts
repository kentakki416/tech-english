import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"

import { buildGrammarCatalog, findGrammarIllustrationIssues } from "../src/builder/build-grammar-catalog"
import { findChoiceAnswerSkewIssues } from "../src/builder/choice-answer-positions"
import { findChoicePositionWordIssues } from "../src/builder/choice-position-words"
import { formatContentIssue, hasContentError } from "../src/builder/content-issue"
import { readContentFiles, readIllustrationSizes, WEB_PUBLIC_DIR } from "../src/builder/read-content-files"
import { summarizeGrammarCatalog } from "../src/builder/summarize-grammar-catalog"

const PACKAGE_DIR = path.join(__dirname, "..")

/**
 * 教材を検査してエラー・注意（4 択の正解の位置の偏りと、選択肢を位置で指す解説を含む）を出力し、エラーが無ければ集計を出して dist/catalog.json に書く。
 * --check なら挿絵も検査し、ファイルは書かない。エラーがあれば終了コードを 1 にする
 */
const buildCatalogJson = (): void => {
  const isCheckOnly = process.argv.includes("--check")
  const { catalog, issues } = buildGrammarCatalog({ files: readContentFiles(path.join(PACKAGE_DIR, "content")) })
  /**
   * api の Docker の build（turbo prune api の出力）には web の public が無いので、build では挿絵を読まない
   */
  const illustrationIssues = catalog && isCheckOnly
    ? findGrammarIllustrationIssues({ catalog, illustrationSizes: readIllustrationSizes(WEB_PUBLIC_DIR) })
    : []
  const allIssues = [
    ...issues,
    ...illustrationIssues,
    ...(catalog ? [...findChoiceAnswerSkewIssues(catalog), ...findChoicePositionWordIssues(catalog)] : []),
  ]
  allIssues.forEach((issue) => (issue.level === "error" ? console.error : console.warn)(formatContentIssue(issue)))
  if (!catalog || hasContentError(illustrationIssues)) {
    process.exitCode = 1
    return
  }
  process.stdout.write(`${summarizeGrammarCatalog(catalog)}\n`)
  if (isCheckOnly) return
  mkdirSync(path.join(PACKAGE_DIR, "dist"), { recursive: true })
  writeFileSync(path.join(PACKAGE_DIR, "dist/catalog.json"), JSON.stringify(catalog))
}

buildCatalogJson()
