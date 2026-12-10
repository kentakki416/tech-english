import type { GrammarExerciseType } from "@repo/domain"

import { BLANK } from "../schema/exercise"
import type { GrammarCatalog, GrammarCatalogExercise } from "../types"

const countExercisesByType = (exercises: readonly GrammarCatalogExercise[], type: GrammarExerciseType): number =>
  exercises.filter((exercise) => exercise.type === type).length

export const summarizeGrammarCatalog = (catalog: GrammarCatalog): string => {
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const sections = chapters.flatMap((chapter) => chapter.sections)
  const sectionExercises = sections.flatMap((section) => section.exercises)
  const testExercises = chapters.flatMap((chapter) => chapter.test.exercises)
  const choiceSentences = [...sectionExercises, ...testExercises].flatMap((exercise) => (exercise.type === "choice" ? [exercise.sentence] : []))
  const chapterLines = chapters.map((chapter) => {
    const sectionMinutes = chapter.sections.reduce((total, section) => total + section.minutes, 0)
    return `  ${chapter.key}: 節 ${chapter.sections.length}、節の合計 ${sectionMinutes} 分 + テスト ${chapter.test.minutes} 分、テスト ${chapter.test.exercises.length} 問`
  })
  return [
    ...chapterLines,
    [
      `章 ${chapters.length}`,
      `節 ${sections.length}（読む ${sections.filter((section) => section.kind === "read").length} / 解く ${sections.filter((section) => section.kind === "practice").length}）`,
      `確認問題 ${sectionExercises.length}`,
      `章末テスト ${testExercises.length}`,
    ].join("、"),
    [
      `例文 ${sections.reduce((total, section) => total + section.examples.length, 0)}`,
      `図 ${sections.reduce((total, section) => total + section.figures.length, 0)}`,
      `確認問題の形式 4 択 ${countExercisesByType(sectionExercises, "choice")}・並べ替え ${countExercisesByType(sectionExercises, "reorder")}・穴埋め ${countExercisesByType(sectionExercises, "fill_blank")}`,
      `4 択の空所なし ${choiceSentences.filter((sentence) => !sentence.includes(BLANK)).length} / ${choiceSentences.length}（章末テストを含む）`,
    ].join("、"),
  ].join("\n")
}
