import {
  type GrammarCatalog,
  type GrammarCatalogChapter,
  type PathCompletion,
  type PathProgress,
  type PathTileDefinition,
  type PathUnitDefinition,
  resolvePathProgress,
} from "@repo/domain"

import type { GrammarContentRepository } from "../repository"

const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

/**
 * 文法のカタログの章を、学習パスのユニット（節ごとのマスの後に、章末テストのマスを並べたもの）にする
 */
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
 * 文法のカタログから学習パスのユニットを作る。章を本の順に並べ、number が第 1 章から続くあいだだけユニットにし、
 * 途中の章が見えなければ、その後ろは見えても出さない
 */
export const buildLearningPathUnits = (catalog: GrammarCatalog): PathUnitDefinition[] => {
  const chapters = catalog.parts.flatMap((part) => part.chapters)
  /**
   * 途中の章が見えないときに後ろを出さないのは、後からその章を公開したときに、先の章を進めていた人の現在地より前への差し込みにならないため
   */
  const firstGapIndex = chapters.findIndex((chapter, index) => chapter.number !== index + 1)
  return chapters.slice(0, firstGapIndex === -1 ? chapters.length : firstGapIndex).map(convertChapterToUnit)
}

/**
 * 文法のカタログを読み、学習パスのユニットを本の順で返す
 */
export const listLearningPathUnits = async (repo: { grammarContentRepository: GrammarContentRepository }): Promise<PathUnitDefinition[]> =>
  buildLearningPathUnits(await repo.grammarContentRepository.getCatalog())

/**
 * 学習パスの進み具合（ユニットごとのマスの状態・現在地のマス・全部埋まったか）を、ユニットと埋まったマスの記録から求める。
 * 鍵のユニット（lockedUnitKeys。ユニットのキーは文法の章のキー）は現在地とマスの状態にだけ効き、埋まったマスとユニットの完了には効かないので、それだけを見るときは省いてよい（省くと鍵をかけない）
 */
export const resolveLearningPathProgress = ({
  completions,
  lockedUnitKeys = NO_LOCKED_UNITS,
  units,
}: {
  completions: readonly PathCompletion[]
  lockedUnitKeys?: ReadonlySet<string>
  units: readonly PathUnitDefinition[]
}): PathProgress => resolvePathProgress({ completions, lockedUnitKeys, units })

/**
 * tileKey が、学習パスのどれかのユニットのマスの key かを判定する
 */
export const isDefinedPathTileKey = (units: readonly PathUnitDefinition[], tileKey: string): boolean =>
  units.some((unit) => unit.tiles.some((tile) => tile.key === tileKey))
