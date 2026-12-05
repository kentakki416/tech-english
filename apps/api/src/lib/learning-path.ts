import { type PathCompletion, type PathProgress, type PathTileDefinition, type PathUnitDefinition, resolvePathProgress } from "@repo/domain"
import type { GrammarCatalog, GrammarCatalogChapter } from "@repo/grammar-content"

import type { GrammarContentRepository } from "../repository"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const convertChapterToUnit = (chapter: GrammarCatalogChapter): PathUnitDefinition => {
  const sectionTiles = chapter.sections.map((section): PathTileDefinition => ({
    key: section.key,
    kind: "grammar_section",
    minutes: section.minutes,
    sectionKey: section.key,
    sectionKind: section.kind,
    title: section.title,
  }))
  const testTile: PathTileDefinition = {
    chapterKey: chapter.key,
    key: chapter.test.key,
    kind: "grammar_test",
    minutes: chapter.test.minutes,
    title: chapter.test.title,
  }
  return {
    chapterKey: chapter.key,
    description: chapter.description,
    key: chapter.key,
    tiles: [...sectionTiles, testTile],
    title: chapter.title,
  }
}

/**
 * 章を本の順に並べ、number が第 1 章から続くあいだだけユニットにする。途中の章が見えなければ、その後ろは見えても出さない
 * （後からその章を公開したときに、先の章を進めていた人の現在地より前への差し込みにならないため）
 */
const buildLearningPathUnits = (catalog: GrammarCatalog): PathUnitDefinition[] => {
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  const firstGapIndex = chapters.findIndex((chapter, index) => chapter.number !== index + 1)
  return chapters.slice(0, firstGapIndex === -1 ? chapters.length : firstGapIndex).map(convertChapterToUnit)
}

export const listLearningPathUnits = async (grammarContentRepository: GrammarContentRepository): Promise<PathUnitDefinition[]> =>
  buildLearningPathUnits(await grammarContentRepository.getCatalog())

export const resolveLearningPathProgress = ({
  completions,
  units,
}: {
  completions: readonly PathCompletion[]
  units: readonly PathUnitDefinition[]
}): PathProgress => resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units })

export const isDefinedPathTileKey = (units: readonly PathUnitDefinition[], tileKey: string): boolean =>
  units.some((unit) => unit.tiles.some((tile) => tile.key === tileKey))

export const forTesting = { buildLearningPathUnits }
