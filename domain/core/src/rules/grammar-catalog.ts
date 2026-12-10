import { GRAMMAR_EXAMPLE_SOURCES } from "../const/grammar"
import type { GrammarExampleSource } from "../types/grammar"
import type { GrammarCatalog, GrammarCatalogChapter } from "../types/grammar-catalog"

const TOP_SOURCE_COUNT = 2

/**
 * 章の status だけを見る（章の中の節と章末テストの status がそろうことは package の検査が保証する）。章が残らない部も落とす
 */
export const filterVisibleGrammarCatalog = (catalog: GrammarCatalog, options: { includeDrafts: boolean }): GrammarCatalog => {
  if (options.includeDrafts) return catalog
  return {
    parts: catalog.parts
      .map((part) => ({ ...part, chapters: part.chapters.filter((chapter) => chapter.status === "published") }))
      .filter((part) => part.chapters.length > 0),
  }
}

export const sumGrammarSectionMinutes = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.minutes, 0)

export const countGrammarSectionExercises = (chapter: GrammarCatalogChapter): number =>
  chapter.sections.reduce((sum, section) => sum + section.exercises.length, 0)

/**
 * 設問の出どころは数えない（章で読む英文の場面を示す値のため）
 */
export const findTopGrammarExampleSources = (chapter: GrammarCatalogChapter): GrammarExampleSource[] => {
  const counts = new Map<GrammarExampleSource, number>()
  for (const example of chapter.sections.flatMap((section) => section.examples)) {
    counts.set(example.source, (counts.get(example.source) ?? 0) + 1)
  }
  return [...counts.entries()]
    .sort(([sourceA, countA], [sourceB, countB]) =>
      countB - countA || GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceA) - GRAMMAR_EXAMPLE_SOURCES.indexOf(sourceB))
    .slice(0, TOP_SOURCE_COUNT)
    .map(([source]) => source)
}
