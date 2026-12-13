import type {
  PathActivityFacts,
  PathCompletion,
  PathProgress,
  PathReach,
  PathTileDefinition,
  PathTileFill,
  PathTileState,
  PathUnitDefinition,
  PathUnitProgress,
} from "../types/learning-path"

import { buildGrammarTestKey } from "./grammar"

/**
 * パス全体での定義の順（index）と、属するユニット
 */
type IndexedTile = {
  index: number
  isLocked: boolean
  tile: PathTileDefinition
  unitIndex: number
}

/**
 * 学習パスの全ユニットのマスを定義の順に 1 列に並べ、パス全体での順（index）・属するユニットの番号・鍵のユニット（lockedUnitKeys）のマスかを付ける
 */
const indexTiles = (units: readonly PathUnitDefinition[], lockedUnitKeys: ReadonlySet<string>): IndexedTile[] =>
  units
    .flatMap((unit, unitIndex) => unit.tiles.map((tile) => ({ isLocked: lockedUnitKeys.has(unit.key), tile, unitIndex })))
    .map((entry, index) => ({ ...entry, index }))

/**
 * 日時の並びのうち、いちばん遅い日時を返す
 */
const findLatestDate = (dates: readonly Date[]): Date => new Date(Math.max(...dates.map((date) => date.getTime())))

/**
 * 学習パスのマス 1 つの状態を決める。埋まっていれば completed、現在地なら current、鍵のユニットのまだのマスなら locked、
 * 一番後ろの埋まったマスより前のまだのマスなら stranded（取り残し）、それ以外は upcoming を返す
 */
const resolveTileState = ({
  completedAt,
  currentIndex,
  indexedTile,
  lastCompletedIndex,
}: {
  completedAt: Date | null
  currentIndex: number | null
  indexedTile: IndexedTile
  lastCompletedIndex: number
}): PathTileState => {
  if (completedAt !== null) return "completed"
  if (indexedTile.index === currentIndex) return "current"
  /**
   * 取り残しより先に見る（鍵のユニットのまだのマスは、現在地より前でも鍵のまま）
   */
  if (indexedTile.isLocked) return "locked"
  if (indexedTile.index < lastCompletedIndex) return "stranded"
  return "upcoming"
}

/**
 * 学習パスの進み具合を、マスの完了の記録から求める。ユニットとマスごとの状態、現在地のマスとその開始の時刻、パスを終えたかを返す。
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
  const indexedTiles = indexTiles(units, lockedUnitKeys)
  const lastCompletedTile = indexedTiles.reduce<IndexedTile | null>(
    (last, entry) => (completedAtByKey.has(entry.tile.key) ? entry : last),
    null,
  )
  const lastCompletedIndex = lastCompletedTile?.index ?? -1
  const currentTile = indexedTiles.find((entry) => entry.index > lastCompletedIndex && !entry.isLocked) ?? null

  const unitProgresses = units.map((unit, unitIndex): PathUnitProgress => {
    const tiles = indexedTiles
      .filter((entry) => entry.unitIndex === unitIndex)
      .map((indexedTile) => {
        const completedAt = completedAtByKey.get(indexedTile.tile.key) ?? null
        return {
          completedAt,
          state: resolveTileState({ completedAt, currentIndex: currentTile?.index ?? null, indexedTile, lastCompletedIndex }),
          tile: indexedTile.tile,
        }
      })
    const completedDates = tiles.flatMap((tile) => (tile.completedAt === null ? [] : [tile.completedAt]))
    const isCompleted = tiles.length > 0 && completedDates.length === tiles.length
    return { completedAt: isCompleted ? findLatestDate(completedDates) : null, isCompleted, tiles, unit }
  })

  return {
    currentTile: currentTile?.tile ?? null,
    currentTileStartedAt: lastCompletedTile ? completedAtByKey.get(lastCompletedTile.tile.key) ?? null : null,
    isCompleted: indexedTiles.length > 0 && currentTile === null,
    units: unitProgresses,
  }
}

/**
 * マスを埋めたことで終わったユニットを返す。そのマスがユニットの中で最後に埋まったときだけユニットを返し、それ以外は null
 * （取り残しを後から埋めてユニットが終わったときは、その取り残しのマスで終わる）。
 * 同じ時刻に埋まったマス（1 つの活動で続けて埋めたマス）はどれも最後とみなす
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

/**
 * 1 つの活動で埋めたマス（tileKeys）で終わったユニットを、ユニットを終えたマスのキーごとに返す。
 * 同じユニットのマスを 2 つ以上埋めたときは、定義の順で最後のマスにだけユニットを付ける
 */
export const findUnitsCompletedByTiles = ({
  progress,
  tileKeys,
}: {
  progress: PathProgress
  tileKeys: ReadonlySet<string>
}): Map<string, PathUnitProgress> =>
  new Map(progress.units.flatMap((unit): [string, PathUnitProgress][] => {
    const filledTiles = unit.tiles.filter((tile) => tileKeys.has(tile.tile.key))
    /**
     * 同じユニットのマスを 2 つ以上埋めると、どれも同じ時刻なので findUnitCompletedByTile はどれにもユニットを返す。
     * ユニットの完了を 1 つに数えるため、定義の順で最後のマスだけで確かめる
     */
    const lastTile = filledTiles[filledTiles.length - 1]
    if (!lastTile || findUnitCompletedByTile({ progress, tileKey: lastTile.tile.key }) === null) return []
    return [[lastTile.tile.key, unit]]
  }))

/**
 * 学習パスの進み具合から、全部のマスが埋まったユニットだけを返す
 */
export const listCompletedUnits = ({ progress }: { progress: PathProgress }): PathUnitProgress[] =>
  progress.units.filter((unit) => unit.isCompleted)

/**
 * 文法の活動でマスを埋めるかを決める。節の完了なら同じ節のマス、章末テストの採点なら同じ章の章末テストのマスで true を返す
 */
export const shouldCompleteTile = ({ activity, tile }: { activity: PathActivityFacts; tile: PathTileDefinition }): boolean => {
  if (activity.kind === "grammar_section_completion") return tile.kind === "grammar_section" && tile.sectionKey === activity.sectionKey
  return tile.kind === "grammar_test" && tile.chapterKey === activity.chapterKey
}

/**
 * 学習パスの進み具合から、取り残しのマス（現在地より前のまだのマス）を定義の順に返す
 */
export const listStrandedTiles = (progress: PathProgress): PathTileDefinition[] =>
  progress.units.flatMap((unit) => unit.tiles.filter((tile) => tile.state === "stranded").map((tile) => tile.tile))

/**
 * 文法の活動で次に埋めるマスを決める。取り残しのマス（定義の順）と現在地のマスのうち、活動の節・章のマスか、
 * すでに完了した節・採点した章末テストのマス（completedGrammarKeys）の最初のものを、活動で埋めるかと合わせて返す。埋めるマスが無ければ null。
 * 取り残しは順を問わずに埋め、現在地より後のまだのマスと鍵のマスは埋めない
 */
export const findGrammarTileToFill = ({
  activity,
  completedGrammarKeys,
  progress,
}: {
  activity: PathActivityFacts
  completedGrammarKeys: ReadonlySet<string>
  progress: PathProgress
}): PathTileFill | null => {
  const strandedTiles = listStrandedTiles(progress)
  const candidateTiles = progress.currentTile ? [...strandedTiles, progress.currentTile] : strandedTiles
  for (const tile of candidateTiles) {
    if (shouldCompleteTile({ activity, tile })) return { isActivityTile: true, tile }
    if (shouldAutoCompleteGrammarTile({ completedGrammarKeys, tile })) return { isActivityTile: false, tile }
  }
  return null
}

/**
 * すでに完了した節・採点した章末テストのマスを、その活動が無くても埋めるかを決める。
 * 節のマスは節のキー、章末テストのマスは章末テストのキー（`{章のキー}.test`）が completedGrammarKeys（完了した節のキーと、採点した章末テストのキー）にあれば true
 */
export const shouldAutoCompleteGrammarTile = ({
  completedGrammarKeys,
  tile,
}: {
  completedGrammarKeys: ReadonlySet<string>
  tile: PathTileDefinition
}): boolean =>
  tile.kind === "grammar_section"
    ? completedGrammarKeys.has(tile.sectionKey)
    : completedGrammarKeys.has(buildGrammarTestKey(tile.chapterKey))

/**
 * ユニットの状態を、マスの状態から決める。全部のマスが埋まっていれば completed、現在地のマスがあれば current、鍵のマスがあれば locked、
 * 取り残しのマスがあれば stranded、それ以外は upcoming を返す
 */
const resolveUnitState = (unit: PathUnitProgress): PathTileState => {
  if (unit.isCompleted) return "completed"
  const tileStates = unit.tiles.map((tile) => tile.state)
  if (tileStates.includes("current")) return "current"
  if (tileStates.includes("locked")) return "locked"
  if (tileStates.includes("stranded")) return "stranded"
  return "upcoming"
}

/**
 * 学習パスのどこまで来たか（終えたユニットの数・現在地のユニットの番号・マスを 1 つでも埋めたか・ユニットごとの状態）を返す
 */
export const summarizePathReach = (progress: PathProgress): PathReach => {
  const currentUnitIndex = progress.units.findIndex((unit) => unit.tiles.some((tile) => tile.state === "current"))
  return {
    completedUnitCount: progress.units.filter((unit) => unit.isCompleted).length,
    currentUnitNumber: currentUnitIndex === -1 ? null : currentUnitIndex + 1,
    hasStarted: progress.units.some((unit) => unit.tiles.some((tile) => tile.completedAt !== null)),
    unitStates: progress.units.map(resolveUnitState),
  }
}
