import { VOCABULARY_TILE_REVIEW_COUNT } from "../const/learning-path"
import type {
  PathActivityFacts,
  PathCompletion,
  PathProgress,
  PathTileDefinition,
  PathTileState,
  PathUnitDefinition,
  PathUnitProgress,
} from "../types/learning-path"

/**
 * パス全体での定義の順（index）と、属するユニット
 */
type IndexedTile = {
  index: number
  isLocked: boolean
  tile: PathTileDefinition
  unitIndex: number
}

const indexTiles = (units: readonly PathUnitDefinition[], lockedUnitKeys: ReadonlySet<string>): IndexedTile[] =>
  units
    .flatMap((unit, unitIndex) => unit.tiles.map((tile) => ({ isLocked: lockedUnitKeys.has(unit.key), tile, unitIndex })))
    .map((entry, index) => ({ ...entry, index }))

const findLatestDate = (dates: readonly Date[]): Date => new Date(Math.max(...dates.map((date) => date.getTime())))

const resolveTileState = ({
  completedAt,
  currentIndex,
  entry,
  lastCompletedIndex,
}: {
  completedAt: Date | null
  currentIndex: number | null
  entry: IndexedTile
  lastCompletedIndex: number
}): PathTileState => {
  if (completedAt !== null) return "completed"
  if (entry.index === currentIndex) return "current"
  /**
   * 取り残しより先に見る（鍵のユニットのまだのマスは、現在地より前でも鍵のまま）
   */
  if (entry.isLocked) return "locked"
  if (entry.index < lastCompletedIndex) return "stranded"
  return "upcoming"
}

/**
 * 現在地は、定義の順で一番後ろの埋まったマスの次の、鍵でないマス。その前のまだのマス（取り残し）へは引き戻さない。
 * 定義に無いキーの完了は無視する
 */
export const resolvePathProgress = ({
  completions,
  lockedUnitKeys,
  units,
}: {
  completions: readonly PathCompletion[]
  lockedUnitKeys: ReadonlySet<string>
  units: readonly PathUnitDefinition[]
}): PathProgress => {
  const completedAtByKey = new Map(completions.map((completion) => [completion.tileKey, completion.completedAt]))
  const entries = indexTiles(units, lockedUnitKeys)
  const lastCompleted = entries.reduce<IndexedTile | null>(
    (last, entry) => (completedAtByKey.has(entry.tile.key) ? entry : last),
    null,
  )
  const lastCompletedIndex = lastCompleted?.index ?? -1
  const current = entries.find((entry) => entry.index > lastCompletedIndex && !entry.isLocked) ?? null

  const unitProgresses = units.map((unit, unitIndex): PathUnitProgress => {
    const tiles = entries
      .filter((entry) => entry.unitIndex === unitIndex)
      .map((entry) => {
        const completedAt = completedAtByKey.get(entry.tile.key) ?? null
        return {
          completedAt,
          state: resolveTileState({ completedAt, currentIndex: current?.index ?? null, entry, lastCompletedIndex }),
          tile: entry.tile,
        }
      })
    const completedDates = tiles.flatMap((tile) => (tile.completedAt === null ? [] : [tile.completedAt]))
    const isCompleted = tiles.length > 0 && completedDates.length === tiles.length
    return { completedAt: isCompleted ? findLatestDate(completedDates) : null, isCompleted, tiles, unit }
  })

  return {
    currentTile: current?.tile ?? null,
    currentTileStartedAt: lastCompleted ? completedAtByKey.get(lastCompleted.tile.key) ?? null : null,
    isCompleted: current === null,
    units: unitProgresses,
  }
}

export const shouldCompleteTile = ({ activity, tile }: { activity: PathActivityFacts; tile: PathTileDefinition }): boolean => {
  if (activity.kind === "reading_submission") return tile.kind === "reading"
  return tile.kind === "vocabulary"
    && (activity.answeredCount >= VOCABULARY_TILE_REVIEW_COUNT || activity.remainingCount === 0)
}

/**
 * 現在地に来た単語のマスで今日の分が 0 枚なら、答える物が無く明日まで進めなくなるので、活動なしで埋める
 */
export const shouldAutoCompleteTile = ({
  tile,
  vocabularyRemainingCount,
}: {
  tile: PathTileDefinition
  vocabularyRemainingCount: number
}): boolean => tile.kind === "vocabulary" && vocabularyRemainingCount === 0

export const findPathTile = ({
  tileKey,
  units,
}: {
  tileKey: string
  units: readonly PathUnitDefinition[]
}): { tile: PathTileDefinition; unit: PathUnitDefinition } | null => {
  for (const unit of units) {
    const tile = unit.tiles.find((candidate) => candidate.key === tileKey)
    if (tile) return { tile, unit }
  }
  return null
}

/**
 * そのマスがユニットの中で最後に埋まったときだけ、そのユニットを返す（取り残しを後から埋めてユニットが終わったときは、その取り残しのマスで終わる）。
 * 同じ時刻に埋まったマス（活動と、それに続けて自動で埋めた単語のマス）はどれも最後とみなす
 */
export const findUnitCompletedByTile = ({ progress, tileKey }: { progress: PathProgress; tileKey: string }): PathUnitProgress | null => {
  for (const unit of progress.units) {
    const tile = unit.tiles.find((candidate) => candidate.tile.key === tileKey)
    if (!tile) continue
    if (unit.completedAt === null || tile.completedAt === null) return null
    return tile.completedAt.getTime() === unit.completedAt.getTime() ? unit : null
  }
  return null
}

export const listCompletedUnits = ({ progress }: { progress: PathProgress }): PathUnitProgress[] =>
  progress.units.filter((unit) => unit.isCompleted)
