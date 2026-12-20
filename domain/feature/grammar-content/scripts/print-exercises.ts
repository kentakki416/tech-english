import path from "node:path"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { formatContentIssue } from "../src/builder/content-issue"
import { formatChapterAnswers, formatChapterExercises } from "../src/builder/format-chapter-exercises"
import { readContentFiles } from "../src/builder/read-content-files"

const PACKAGE_DIR = path.join(__dirname, "..")

/**
 * 引数の章のキーの章の、節の本文・確認問題・章末テストを、正解と解説を除いて標準出力に書く。--answers なら設問のキーごとの正解だけを書く。
 * 下書きの章も出す。章のキーが無いか知らないキー、または教材にエラーがあるときは、理由を標準エラーに書いて終了コードを 1 にする
 */
const printExercises = (): void => {
  const args = process.argv.slice(2)
  const chapterKey = args.find((arg) => !arg.startsWith("-"))
  const { catalog, issues } = buildGrammarCatalog({ files: readContentFiles(path.join(PACKAGE_DIR, "content")) })
  if (!catalog) {
    issues.filter((issue) => issue.level === "error").forEach((issue) => console.error(formatContentIssue(issue)))
    console.error("教材にエラーがあるので出せない。check の出力を見て直す")
    process.exitCode = 1
    return
  }
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const chapter = chapters.find((candidate) => candidate.key === chapterKey)
  if (!chapter) {
    const reason = chapterKey === undefined ? "章のキーが無い" : `章のキー ${chapterKey} の章が無い`
    console.error(`${reason}。次のどれかを渡す: ${chapters.map((candidate) => candidate.key).join(" / ")}`)
    process.exitCode = 1
    return
  }
  process.stdout.write(args.includes("--answers") ? formatChapterAnswers(chapter) : formatChapterExercises(chapter))
}

printExercises()
