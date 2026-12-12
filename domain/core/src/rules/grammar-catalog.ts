import { GRAMMAR_EXAMPLE_SOURCES } from "../const/grammar"
import type { GrammarExampleSource, GrammarSectionProgress } from "../types/grammar"
import type { GrammarCatalog, GrammarCatalogChapter } from "../types/grammar-catalog"
import type { Plan } from "../types/plan"

import { buildGrammarTestKey } from "./grammar"
import { isPlanAtLeast } from "./plan"

const TOP_SOURCE_COUNT = 2

/**
 * 文法の目次を、利用者に見せる章だけに絞る。includeDrafts ならそのまま返し、そうでなければ公開中（published）の章だけを残して、章が残らない部も落とす
 */
export const filterVisibleGrammarCatalog = (catalog: GrammarCatalog, options: { includeDrafts: boolean }): GrammarCatalog => {
  if (options.includeDrafts) return catalog
  return {
    parts: catalog.parts
      /**
       * 章の中の節と章末テストの status が章とそろうことは package の検査が保証するので、章の status だけを見る
       */
      .map((part) => ({ ...part, chapters: part.chapters.filter((chapter) => chapter.status === "published") }))
      .filter((part) => part.chapters.length > 0),
  }
}

/**
 * 章を学ぶ目安の時間（分）を、章の中の節の minutes の合計で求める
 */
export const sumGrammarSectionMinutes = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.minutes, 0)

/**
 * 章の中の節の設問の数を合計する（章末テストの設問は含まない）
 */
export const countGrammarSectionExercises = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.exercises.length, 0)

/**
 * 章の例文の出どころ（GrammarExampleSource）を、多い順に上位 TOP_SOURCE_COUNT 個返す。数が同じなら GRAMMAR_EXAMPLE_SOURCES の順にする
 */
export const findTopGrammarExampleSources = (chapter: GrammarCatalogChapter): GrammarExampleSource[] => {
  const exampleCountBySource = new Map<GrammarExampleSource, number>()
  /**
   * 章で読む英文の場面を示す値なので、設問の出どころは数えず、例文だけを数える
   */
  for (const example of chapter.sections.flatMap((section) => section.examples)) {
    exampleCountBySource.set(example.source, (exampleCountBySource.get(example.source) ?? 0) + 1)
  }
  return [...exampleCountBySource.entries()]
    .sort(([sourceA, countA], [sourceB, countB]) =>
      countB - countA || GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceA) - GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceB))
    .slice(0, TOP_SOURCE_COUNT)
    .map(([source]) => source)
}

/**
 * 章の確認問題と章末テストに、plan では鍵がかかるか（章が求めるプランに plan が届かないか）を判定する。解説はどのプランでも読める
 */
export const isGrammarChapterLocked = ({ chapter, plan }: { chapter: Pick<GrammarCatalogChapter, "requiredPlan">; plan: Plan }): boolean =>
  !isPlanAtLeast(plan, chapter.requiredPlan)

/**
 * 文法の目次の章のうち、plan では確認問題と章末テストに鍵がかかる章のキーを返す
 */
export const listLockedGrammarChapterKeys = (catalog: GrammarCatalog, plan: Plan): Set<string> =>
  new Set(catalog.parts
    .flatMap((part) => part.chapters)
    .filter((chapter) => isGrammarChapterLocked({ chapter, plan }))
    .map((chapter) => chapter.key))

/**
 * 文法の章の数と、そのうち全部の節を完了して章末テストを採点した章（合格は問わない）の数を返す。
 * progressList はユーザーの節と章末テストの進み（章末テストの行のキーは `{章のキー}.test`）。完了の時刻のある行を終えたとみなす
 */
export const summarizeGrammarChapterCompletion = (
  catalog: GrammarCatalog,
  progressList: readonly Pick<GrammarSectionProgress, "completedAt" | "sectionKey">[],
): { chapterCount: number; completedChapterCount: number } => {
  const completedKeys = new Set(progressList.filter((progress) => progress.completedAt !== null).map((progress) => progress.sectionKey))
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const completedChapters = chapters.filter((chapter) =>
    chapter.sections.length > 0
    && chapter.sections.every((section) => completedKeys.has(section.key))
    && completedKeys.has(buildGrammarTestKey(chapter.key)))
  return { chapterCount: chapters.length, completedChapterCount: completedChapters.length }
}
