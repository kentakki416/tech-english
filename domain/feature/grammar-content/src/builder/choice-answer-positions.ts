import type { GrammarCatalog, GrammarCatalogChapter } from "@repo/domain"

import { type ContentIssue, createContentWarning } from "./content-issue"

const CHOICE_COUNT = 4

/**
 * 学ぶ人が正解を位置で当てられないように、章の 4 択の正解が 1 つの位置に寄ってよい割合（%）の上限
 */
const MAX_ANSWER_POSITION_PERCENT = 40

/**
 * 4 択が 2 問以下の章は、どう並べても 1 つの位置が 50% 以上になるので、偏りを見ない
 */
const MIN_CHOICE_COUNT_TO_CHECK = 3

/**
 * 章の 4 択（節の確認問題と章末テスト）の正解の位置（answer の 0〜3）ごとの問題の数を、位置の順に並べて返す
 */
export const countChoiceAnswerPositions = (chapter: GrammarCatalogChapter): number[] => {
  const answers = [...chapter.sections.flatMap((section) => section.exercises), ...chapter.test.exercises]
    .flatMap((exercise) => (exercise.type === "choice" ? [exercise.answer] : []))
  return Array.from({ length: CHOICE_COUNT }, (_unused, position) => answers.filter((answer) => answer === position).length)
}

/**
 * 正解の位置ごとの問題の数（positionCounts）が、1 つの位置に MAX_ANSWER_POSITION_PERCENT より多く寄っているかを判定する。
 * 4 択が MIN_CHOICE_COUNT_TO_CHECK 問より少なければ false
 */
const isChoiceAnswerSkewed = (positionCounts: readonly number[]): boolean => {
  const total = positionCounts.reduce((sum, count) => sum + count, 0)
  return total >= MIN_CHOICE_COUNT_TO_CHECK && Math.max(...positionCounts) * 100 > total * MAX_ANSWER_POSITION_PERCENT
}

/**
 * 正解の位置ごとの問題の数を、要約と注意に出す `0:8・1:5・2:0・3:0` の形にする
 */
export const formatChoiceAnswerPositions = (positionCounts: readonly number[]): string =>
  positionCounts.map((count, position) => `${position}:${count}`).join("・")

/**
 * 章ごとに 4 択の正解の位置を数え、偏っている（isChoiceAnswerSkewed）章ごとに choice_answer_skewed の注意を作る
 */
export const findChoiceAnswerSkewIssues = (catalog: GrammarCatalog): ContentIssue[] =>
  catalog.parts
    .flatMap((part) => part.chapters)
    .flatMap((chapter) => {
      const positionCounts = countChoiceAnswerPositions(chapter)
      if (!isChoiceAnswerSkewed(positionCounts)) return []
      const total = positionCounts.reduce((sum, count) => sum + count, 0)
      const maxCount = Math.max(...positionCounts)
      const skewedPosition = positionCounts.indexOf(maxCount)
      return [createContentWarning(
        "choice_answer_skewed",
        chapter.key,
        `4 択の正解が answer: ${skewedPosition} に寄っている（${total} 問中 ${maxCount} 問、${Math.round((maxCount / total) * 100)}%）。`
          + `どの位置も ${MAX_ANSWER_POSITION_PERCENT}% までになるように選択肢を並べ替えて、answer を直す`,
      )]
    })

export const forTesting = { isChoiceAnswerSkewed }
