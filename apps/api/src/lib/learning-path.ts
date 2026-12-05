import { type PathCompletion, type PathProgress, type PathUnitDefinition, resolvePathProgress } from "@repo/domain"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

/**
 * 文法の章からユニットを組む処理がまだ無いので、ボードにユニットは無い
 */
const PATH_UNITS: readonly PathUnitDefinition[] = []

const DEFINED_TILE_KEYS: ReadonlySet<string> = new Set(PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key)))

export const resolveLearningPathProgress = (completions: readonly PathCompletion[]): PathProgress =>
  resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units: PATH_UNITS })

export const isDefinedPathTileKey = (tileKey: string): boolean => DEFINED_TILE_KEYS.has(tileKey)
