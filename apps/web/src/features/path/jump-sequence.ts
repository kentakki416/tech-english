import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

/**
 * toTileKey が null なら次のマスが無い（パスの最後で、その場で跳ぶ）
 */
export type JumpStep = {
  completesUnitKey: string | null
  fromTileKey: string
  toTileKey: string | null
}

/**
 * instantTileKeys は跳ばずにまとめて色を変えるマス
 */
export type JumpPlan = {
  instantTileKeys: string[]
  steps: JumpStep[]
}

/**
 * 演出の途中でボードに描く状態。api の状態から演出待ちのマスを巻き戻し、1 マスずつ進める
 */
export type PathDisplayState = {
  completedTileKeys: ReadonlySet<string>
  currentTileKey: string | null
}

/**
 * これを超えて溜まったら、最後の 1 マスだけ跳ぶ（1 マスずつ跳ぶと待たされるため）
 */
export const MAX_SEQUENTIAL_JUMPS = 3

type OrderedTile = {
  isLastOfUnit: boolean
  key: string
  title: string
  unitKey: string
  unitOrder: number
  unitTitle: string
}

/**
 * 学習パスのユニットのマスをパスの順に 1 列に並べ、各マスにユニットのキー・順・題と、ユニットの最後のマスかを付ける
 */
const flattenTiles = (units: LearningPathUnit[]): OrderedTile[] =>
  units.flatMap(unit => unit.tiles.map((tile, tileIndex) => ({
    isLastOfUnit: tileIndex === unit.tiles.length - 1,
    key: tile.key,
    title: tile.title,
    unitKey: unit.key,
    unitOrder: unit.order,
    unitTitle: unit.title,
  })))

/**
 * ボードの演出で、演出待ちのマスのキー（埋まった順）からルミが跳ぶ順を決める。MAX_SEQUENTIAL_JUMPS を超えたら最後の 1 マスだけ跳び、
 * ほかはまとめて色を変える。最後に跳ぶマスの行き先は api の現在地で、学習パスに無いキーは演出しない
 */
export const planJumpSequence = ({
  currentTileKey,
  pendingTileKeys,
  units,
}: {
  currentTileKey: string | null
  pendingTileKeys: string[]
  units: LearningPathUnit[]
}): JumpPlan => {
  const tilesByKey = new Map(flattenTiles(units).map(tile => [tile.key, tile]))
  const knownPendingKeys = pendingTileKeys.filter(key => tilesByKey.has(key))
  const isCompressed = knownPendingKeys.length > MAX_SEQUENTIAL_JUMPS
  const jumpingKeys = isCompressed ? knownPendingKeys.slice(-1) : knownPendingKeys
  return {
    instantTileKeys: isCompressed ? knownPendingKeys.slice(0, -1) : [],
    steps: jumpingKeys.map((key, index) => {
      const tile = tilesByKey.get(key)
      return {
        completesUnitKey: tile?.isLastOfUnit ? tile.unitKey : null,
        fromTileKey: key,
        toTileKey: jumpingKeys[index + 1] ?? currentTileKey,
      }
    }),
  }
}

/**
 * 演出をしないときのボードの状態（api で完了のマスと、api の現在地）を作る
 */
export const buildSettledDisplay = ({
  currentTileKey,
  units,
}: {
  currentTileKey: string | null
  units: LearningPathUnit[]
}): PathDisplayState => ({
  completedTileKeys: new Set(units.flatMap(unit => unit.tiles.filter(tile => tile.state === "completed").map(tile => tile.key))),
  currentTileKey,
})

/**
 * 演出を始める前のボードの状態を作る。演出待ちのマスを完了から外して「まだ」に戻し、最初に跳ぶマスを現在地にする。跳ぶマスが無ければ api の状態のまま
 */
export const rewindPendingTiles = ({
  currentTileKey,
  plan,
  units,
}: {
  currentTileKey: string | null
  plan: JumpPlan
  units: LearningPathUnit[]
}): PathDisplayState => {
  const settledDisplay = buildSettledDisplay({ currentTileKey, units })
  const firstStep = plan.steps[0]
  if (!firstStep) return settledDisplay
  const pendingKeys = new Set([...plan.instantTileKeys, ...plan.steps.map(step => step.fromTileKey)])
  return {
    completedTileKeys: new Set([...settledDisplay.completedTileKeys].filter(key => !pendingKeys.has(key))),
    currentTileKey: firstStep.fromTileKey,
  }
}

/**
 * ボードの状態に、まとめて色を変えるマス（tileKeys）を完了として足す
 */
export const applyInstantTiles = (display: PathDisplayState, tileKeys: string[]): PathDisplayState => ({
  ...display,
  completedTileKeys: new Set([...display.completedTileKeys, ...tileKeys]),
})

/**
 * ボードの状態を 1 回跳んだ後へ進める。跳び立ったマスを完了にし、行き先のマスを現在地にする
 */
export const applyJumpStep = (display: PathDisplayState, step: JumpStep): PathDisplayState => ({
  completedTileKeys: new Set([...display.completedTileKeys, step.fromTileKey]),
  currentTileKey: step.toTileKey,
})

/**
 * 演出の途中のボードで、マスに見せる状態を決める。ボードの状態で完了・現在地のマスはそのまま、巻き戻したマス（api では完了か現在地）は「未到達」、
 * 鍵・取り残しのマスは api の状態のまま
 */
export const resolveDisplayedTileState = (tile: LearningPathTile, display: PathDisplayState): LearningPathTile["state"] => {
  if (display.completedTileKeys.has(tile.key)) return "completed"
  if (tile.key === display.currentTileKey) return "current"
  if (tile.state === "completed" || tile.state === "current") return "upcoming"
  return tile.state
}

/**
 * ユニットのマスのうち、ボードの状態で完了になっている数を数える
 */
export const countDisplayedCompletedTiles = (unit: LearningPathUnit, display: PathDisplayState): number =>
  unit.tiles.filter(tile => display.completedTileKeys.has(tile.key)).length

/**
 * 跳ぶ順の中に、ユニットを終えるマスがあるかを返す
 */
export const hasUnitCompletion = (plan: JumpPlan): boolean => plan.steps.some(step => step.completesUnitKey !== null)

/**
 * 演出で終えたマス・ユニットと次のマスを伝える、読み上げの文を作る。演出が無ければ空文字
 */
export const buildCelebrationAnnouncement = ({ plan, units }: { plan: JumpPlan, units: LearningPathUnit[] }): string => {
  const lastStep = plan.steps.at(-1)
  if (!lastStep) return ""
  const tilesByKey = new Map(flattenTiles(units).map(tile => [tile.key, tile]))
  const completedCount = plan.instantTileKeys.length + plan.steps.length
  const completedText = completedCount === 1
    ? `『${tilesByKey.get(lastStep.fromTileKey)?.title}』を完了しました。`
    : `${completedCount} つのマスを完了しました。`
  /**
   * まとめて色を変えたマスで終えたユニットも読み上げる
   */
  const unitTexts = [...plan.instantTileKeys, ...plan.steps.map(step => step.fromTileKey)].flatMap((key) => {
    const tile = tilesByKey.get(key)
    return tile?.isLastOfUnit ? [`ユニット ${tile.unitOrder}『${tile.unitTitle}』を終えました。`] : []
  })
  const nextTile = lastStep.toTileKey === null ? undefined : tilesByKey.get(lastStep.toTileKey)
  const nextText = nextTile ? `次は『${nextTile.title}』です。` : "すべてのマスを終えました。"
  return `${completedText}${unitTexts.join("")}${nextText}`
}

/**
 * 学習パスの最後の蛍籠の状態を決める。開く演出の途中なら opening、最後のマスが完了していれば open、それ以外は closed
 */
export const resolveCageState = ({
  display,
  isOpening,
  lastTileKey,
}: {
  display: PathDisplayState
  isOpening: boolean
  lastTileKey: string
}): "closed" | "open" | "opening" => {
  if (isOpening) return "opening"
  return display.completedTileKeys.has(lastTileKey) ? "open" : "closed"
}

/**
 * 演出待ちはパスのマスの数を超えない。目次の案の 27 章 × 1 章 6 マスまで（節 5・章末テスト）で 162 マスなので、200 で足りる
 */
const MAX_ACKNOWLEDGED_TILE_KEYS = 200

/**
 * 演出を見せたマスのキーを、重複を除いて size 個ずつに分ける。除いた後が MAX_ACKNOWLEDGED_TILE_KEYS を超えたら null を返す
 */
export const chunkTileKeys = (tileKeys: string[], size: number): string[][] | null => {
  const uniqueKeys = [...new Set(tileKeys)]
  /**
   * パスのマスの数を超えるのは、正しい呼び出しではない
   */
  if (uniqueKeys.length > MAX_ACKNOWLEDGED_TILE_KEYS) return null
  return Array.from({ length: Math.ceil(uniqueKeys.length / size) }, (_, index) => uniqueKeys.slice(index * size, (index + 1) * size))
}
