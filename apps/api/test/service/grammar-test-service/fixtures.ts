import type { GrammarActivity, GrammarCatalogTest, GrammarTestAnswerItem } from "@repo/domain"

import type { GrammarTestSubmission } from "../../../src/repository"
import { buildGrammarCatalogFixture } from "../../fixture/grammar-catalog"
import { buildGrammarActivity, createGrammarProgressRepo } from "../grammar-progress-service/fixtures"

export { CLIENT_ACTIVITY_ID, FIXED_NOW, TODAY, TX, USER } from "../grammar-progress-service/fixtures"

/**
 * fixture の章 alpha の章末テスト（q-1〜q-3 の 4 択。正解はどれも 0）
 */
export const ALPHA_TEST: GrammarCatalogTest = buildGrammarCatalogFixture().parts[0].chapters[0].test

/**
 * 章 alpha の章末テストの q-1〜q-3 への答えを、先頭の correctCount 問を正解（0）、残りを不正解（1）にして作る
 */
export const buildTestAnswers = (correctCount: number) =>
  ALPHA_TEST.exercises.map((exercise, index) => ({
    answer: { choiceIndex: index < correctCount ? 0 : 1, type: "choice" as const },
    exerciseKey: exercise.key,
  }))

/**
 * 章 alpha の章末テストの採点の明細を、先頭の correctCount 問を正解にして作る
 */
export const buildTestItems = (correctCount: number): GrammarTestAnswerItem[] =>
  buildTestAnswers(correctCount).map((item, index) => ({ ...item, isCorrect: index < correctCount }))

/**
 * 章 alpha の章末テストの採点の活動（3 問中 correctCount 問正解）を作る
 */
export const buildTestActivity = (overrides: Partial<GrammarActivity> & { correctCount: number }): GrammarActivity =>
  buildGrammarActivity({
    answer: { items: buildTestItems(overrides.correctCount) },
    exerciseCount: 3,
    exerciseKey: null,
    isCorrect: null,
    kind: "test",
    sectionKey: ALPHA_TEST.key,
    ...overrides,
  })

/**
 * 章 alpha の章末テストの採点（3 問中 correctCount 問正解）を、2026-10-0{id} に採点したものとして作る
 */
export const buildTestSubmission = (id: number, correctCount: number, overrides: Partial<GrammarTestSubmission> = {}): GrammarTestSubmission => ({
  id,
  answerItems: buildTestItems(correctCount),
  clientActivityId: crypto.randomUUID(),
  correctCount,
  exerciseCount: 3,
  sectionKey: ALPHA_TEST.key,
  studyDate: `2026-10-0${id}`,
  createdAt: new Date(`2026-10-0${id}T00:00:00.000Z`),
  ...overrides,
})

/**
 * 文法の repo の mock を作る。章末テストは章 alpha のものだけを引ける
 */
export const createGrammarTestRepo = () => {
  const repo = createGrammarProgressRepo()
  repo.grammarContentRepository.findTest.mockImplementation(async (chapterKey) => (chapterKey === "alpha" ? ALPHA_TEST : null))
  return repo
}
