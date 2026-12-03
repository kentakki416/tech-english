import { LEARNING_PATH_UNITS, type PathCompletion, type PathProgress, resolvePathProgress } from "@repo/domain"

/**
 * 鍵のユニットを作るプランの判定がまだ無いので、誰にも鍵をかけない
 */
const NO_LOCKED_UNITS: ReadonlySet<string> = new Set()

const DEFINED_TILE_KEYS: ReadonlySet<string> = new Set(LEARNING_PATH_UNITS.flatMap((unit) => unit.tiles.map((tile) => tile.key)))

export const resolveLearningPathProgress = (completions: readonly PathCompletion[]): PathProgress =>
  resolvePathProgress({ completions, lockedUnitKeys: NO_LOCKED_UNITS, units: LEARNING_PATH_UNITS })

export const isDefinedPathTileKey = (tileKey: string): boolean => DEFINED_TILE_KEYS.has(tileKey)
