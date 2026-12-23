import type { GrammarCatalogChapter, GrammarCatalogExercise } from "@repo/domain"

import { buildGrammarCatalog } from "../src/builder/build-grammar-catalog"
import { formatChapterAnswers, formatChapterExercises } from "../src/builder/format-chapter-exercises"

import { readSampleFiles } from "./helpers/content-files"

/**
 * 見本の教材の章（受動態）を作る。作れなければ throw する
 */
const buildSampleChapter = (): GrammarCatalogChapter => {
  const chapter = buildGrammarCatalog({ files: readSampleFiles() }).catalog?.parts[0]?.chapters[0]
  if (!chapter) throw new Error("見本の章を作れない")
  return chapter
}

/**
 * 章の節の確認問題と章末テストの設問を、節の順、最後に章末テストの順で並べる
 */
const listChapterExercises = (chapter: GrammarCatalogChapter): GrammarCatalogExercise[] =>
  [...chapter.sections.flatMap((section) => section.exercises), ...chapter.test.exercises]

/**
 * 設問の正解（answer・answers・accepted）と解説（explanation_ja・mistake_ja）を、どれも元と違う値に替える
 */
const replaceAnswerFields = (exercise: GrammarCatalogExercise): GrammarCatalogExercise => {
  const exerciseWithReplacedExplanations = { ...exercise, explanationJa: "替えた解説", mistakeJa: "替えたよくある間違い" }
  switch (exerciseWithReplacedExplanations.type) {
  case "choice":
    return { ...exerciseWithReplacedExplanations, answer: (exerciseWithReplacedExplanations.answer + 1) % exerciseWithReplacedExplanations.choices.length }
  case "fill_blank":
    return { ...exerciseWithReplacedExplanations, accepted: ["替えた正解"] }
  case "reorder":
    return { ...exerciseWithReplacedExplanations, answers: [["替えた", "正解"]] }
  }
}

describe("formatChapterExercises", () => {
  describe("正常系", () => {
    it("見本の章の出力に、どの設問の解説とよくある間違いも出ない", () => {
      const chapter = buildSampleChapter()

      const output = formatChapterExercises(chapter)

      listChapterExercises(chapter).forEach((exercise) => {
        expect(output).not.toContain(exercise.explanationJa)
        expect(output).not.toContain(exercise.mistakeJa)
      })
    })

    it("正解と解説の欄を替えても出力が変わらない（正解と解説を読んでいない）", () => {
      const chapter = buildSampleChapter()
      const replacedChapter: GrammarCatalogChapter = {
        ...chapter,
        sections: chapter.sections.map((section) => ({ ...section, exercises: section.exercises.map(replaceAnswerFields) })),
        test: { ...chapter.test, exercises: chapter.test.exercises.map(replaceAnswerFields) },
      }

      expect(formatChapterExercises(replacedChapter)).toBe(formatChapterExercises(chapter))
    })

    it("節の本文の例文と、すべての設問の問い・ヒントが出る", () => {
      const chapter = buildSampleChapter()

      const output = formatChapterExercises(chapter)

      chapter.sections.flatMap((section) => section.examples).forEach((example) => {
        expect(output).toContain(`訳：${example.ja}`)
      })
      listChapterExercises(chapter).forEach((exercise) => {
        expect(output).toContain(`問い：${exercise.promptJa}`)
        if (exercise.hintJa !== null) expect(output).toContain(`ヒント：${exercise.hintJa}`)
      })
    })

    it("設問のキーを出さず、節・章末テストごとに 1 から数えた「問 N」の見出しを出す", () => {
      const chapter = buildSampleChapter()

      const output = formatChapterExercises(chapter)

      listChapterExercises(chapter).forEach((exercise) => {
        expect(output).not.toContain(exercise.key)
      })
      expect(output.split("\n").filter((line) => /^#+ 問 \d+$/.test(line))).toEqual([
        ...chapter.sections.flatMap((section) => section.exercises.map((_, index) => `#### 問 ${index + 1}`)),
        ...chapter.test.exercises.map((_, index) => `### 問 ${index + 1}`),
      ])
    })

    it("本文のインラインコードとコード・例文のコード・並べ替えの語にバッククォートがあっても、区切りを中の並びより長くして出す", () => {
      const chapter = buildSampleChapter()
      const codeWithFence = "```ts\nconst a = 1\n```"
      const chapterWithBackticks: GrammarCatalogChapter = {
        ...chapter,
        sections: chapter.sections.map((section) => ({
          ...section,
          blocks: [
            { runs: [{ bold: false, code: true, text: "`a`" }], type: "paragraph" },
            { lang: "md", text: codeWithFence, type: "code" },
            ...section.examples.map((example) => ({ example: { ...example, code: "````" }, type: "example" as const })),
          ],
          exercises: section.exercises.map((exercise) => (exercise.type === "reorder" ? { ...exercise, tokens: ["a``b"] } : exercise)),
        })),
      }

      const output = formatChapterExercises(chapterWithBackticks)

      expect(output).toContain("`` `a` ``")
      expect(output).toContain(`\`\`\`\`md\n${codeWithFence}\n\`\`\`\``)
      expect(output).toContain("`````\n````\n`````")
      expect(output).toContain("語：```a``b```")
    })
  })
})

describe("formatChapterAnswers", () => {
  describe("正常系", () => {
    it("見本の章のすべての設問を、節・章末テストごとの「問 N」と設問のキーの正解の行として 1 回ずつ出す", () => {
      const chapter = buildSampleChapter()

      const answerLines = formatChapterAnswers(chapter).split("\n").filter((line) => line.startsWith("- "))

      expect(answerLines.map((line) => line.slice(0, line.indexOf(": ")))).toEqual([
        ...chapter.sections.flatMap((section) => section.exercises.map((exercise, index) => `- 問 ${index + 1}（${exercise.key}）`)),
        ...chapter.test.exercises.map((exercise, index) => `- 問 ${index + 1}（${exercise.key}）`),
      ])
    })

    it("4 択は 1 から数えた番号と選択肢、並べ替えは語をつないだ文（正解が 2 つ以上なら ／ で区切る）、穴埋めは正解になる言い方を出す", () => {
      const output = formatChapterAnswers(buildSampleChapter())

      expect(output).toContain("- 問 1（endpoint-was-deprecated）: 2. was deprecated\n")
      expect(output).toContain("- 問 7（not-supported-on-windows）: This feature is not supported on Windows yet"
        + " ／ This feature is not yet supported on Windows ／ This feature is not supported yet on Windows\n")
      expect(output).toContain("- 問 8（logs-are-kept）: are kept\n")
    })
  })
})
