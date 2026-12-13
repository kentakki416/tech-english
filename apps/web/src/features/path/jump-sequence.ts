import type { LearningPathTile, LearningPathUnit } from "@/features/path/path-labels"

/**
 * toTileKey が null なら次のマスが無い（パスの最後で、その場で跳ぶ）。isInPlace ならルミは跳ばずに toTileKey のマスに留まり、fromTileKey のマスだけを塗る
 */
export type JumpStep = {
  completesUnitKey: string | null
  fromTileKey: string
  isInPlace: boolean
  toTileKey: string | null
}

/**
 * instantTileKeys は跳ばずにまとめて色を変える前へ進むマス、instantStrandedTileKeys はその場で塗る歩と一緒にまとめて色を変える取り残しのマス
 */
export type JumpPlan = {
  instantStrandedTileKeys: string[]
  instantTileKeys: string[]
  steps: JumpStep[]
}

/**
 * 演出の途中でボードに描く状態。api の状態から演出待ちのマスを巻き戻し、1 マスずつ進める。strandedTileKeys は、その場で塗るまで取り残しに見せるマス
 */
export type PathDisplayState = {
  completedTileKeys: ReadonlySet<string>
  currentTileKey: string | null
  strandedTileKeys: ReadonlySet<string>
}

/**
 * 前へ進むマス・取り残しのマスがそれぞれこれを超えて溜まったら、最後の 1 マスだけを歩にする（1 マスずつだと待たされるため）
 */
export const MAX_SEQUENTIAL_JUMPS = 3

/**
 * 歩にするマスのキーの並びが MAX_SEQUENTIAL_JUMPS を超えたら、最後の前までのキー（まとめて色を変えるマス）を返す。超えなければ空
 */
const listInstantTileKeys = (tileKeys: string[]): string[] => tileKeys.length > MAX_SEQUENTIAL_JUMPS ? tileKeys.slice(0, -1) : []

/**
 * 演出待ちのマスのキー（埋まった順）から、api が完了とした（is_completed）ユニットごとに演出待ちで最後に埋まったマスを探し、マスのキーごとにそのユニットを返す
 */
const findUnitCompletingTiles = ({
  pendingTileKeys,
  units,
}: {
  pendingTileKeys: string[]
  units: LearningPathUnit[]
}): Map<string, LearningPathUnit> =>
  new Map(units.flatMap((unit) => {
    if (!unit.is_completed) return []
    const unitTileKeys = new Set(unit.tiles.map(tile => tile.key))
    const lastPendingKey = pendingTileKeys.findLast(key => unitTileKeys.has(key))
    return lastPendingKey === undefined ? [] : [[lastPendingKey, unit] as const]
  }))

/**
 * 演出待ちのマスのキー（埋まった順）から、取り残しを埋めたマスを探す。パスでそれより後ろに、先に埋まったマス
 * （演出待ちに無い完了のマスか、演出待ちでそれより前に並ぶマス）があるマス
 */
const findStrandedFillKeys = ({
  pendingTileKeys,
  units,
}: {
  pendingTileKeys: string[]
  units: LearningPathUnit[]
}): Set<string> => {
  const pathTiles = units.flatMap(unit => unit.tiles)
  const fillIndexByKey = new Map(pendingTileKeys.map((key, index) => [key, index]))
  return new Set(pendingTileKeys.filter((key, fillIndex) => {
    const laterTiles = pathTiles.slice(pathTiles.findIndex(tile => tile.key === key) + 1)
    /**
     * 埋めた時点でパスの後ろのマスが埋まっていたなら、そのマスは現在地より前の取り残しだった
     */
    return laterTiles.some(tile => tile.state === "completed" && (fillIndexByKey.get(tile.key) ?? -1) < fillIndex)
  }))
}

/**
 * ボードの演出で、演出待ちのマスのキー（埋まった順）から歩の順を決める。取り残しを埋めたマス（findStrandedFillKeys）は、ルミを跳ばさずに
 * その場で塗る歩にする。前へ進むマスと取り残しのマスは、それぞれ MAX_SEQUENTIAL_JUMPS を超えたら最後の 1 マスだけを歩にし、ほかはまとめて色を変える。
 * 跳ぶ歩の行き先とその場で塗る歩でルミの留まるマスは、後ろの跳ぶマスか、無ければ api の現在地で、学習パスに無いキーは演出しない。
 * ユニットを終えるマス（findUnitCompletingTiles）の歩には、ユニットの完了の印を付ける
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
  const pathTileKeys = new Set(units.flatMap(unit => unit.tiles.map(tile => tile.key)))
  const knownPendingKeys = pendingTileKeys.filter(key => pathTileKeys.has(key))
  const unitByCompletingTileKey = findUnitCompletingTiles({ pendingTileKeys: knownPendingKeys, units })
  const strandedFillKeys = findStrandedFillKeys({ pendingTileKeys: knownPendingKeys, units })
  const instantTileKeys = listInstantTileKeys(knownPendingKeys.filter(key => !strandedFillKeys.has(key)))
  const instantStrandedTileKeys = listInstantTileKeys(knownPendingKeys.filter(key => strandedFillKeys.has(key)))
  const stepKeys = knownPendingKeys.filter(key => !instantTileKeys.includes(key) && !instantStrandedTileKeys.includes(key))
  return {
    instantStrandedTileKeys,
    instantTileKeys,
    steps: stepKeys.map((key, index) => ({
      completesUnitKey: unitByCompletingTileKey.get(key)?.key ?? null,
      fromTileKey: key,
      isInPlace: strandedFillKeys.has(key),
      toTileKey: stepKeys.slice(index + 1).find(nextKey => !strandedFillKeys.has(nextKey)) ?? currentTileKey,
    })),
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
  strandedTileKeys: new Set(),
})

/**
 * 演出を始める前のボードの状態を作る。演出待ちのマスを完了から外して「まだ」（その場で塗るマスは取り残し）に戻し、最初に跳ぶマスを現在地にする。
 * 跳ぶマスが無ければ現在地は api のまま、演出が無ければ api の状態のまま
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
  if (plan.steps.length === 0) return settledDisplay
  const pendingKeys = new Set([...plan.instantTileKeys, ...plan.instantStrandedTileKeys, ...plan.steps.map(step => step.fromTileKey)])
  return {
    completedTileKeys: new Set([...settledDisplay.completedTileKeys].filter(key => !pendingKeys.has(key))),
    currentTileKey: plan.steps.find(step => !step.isInPlace)?.fromTileKey ?? currentTileKey,
    strandedTileKeys: new Set([...plan.instantStrandedTileKeys, ...plan.steps.filter(step => step.isInPlace).map(step => step.fromTileKey)]),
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
  ...display,
  completedTileKeys: new Set([...display.completedTileKeys, step.fromTileKey]),
  currentTileKey: step.toTileKey,
})

/**
 * 演出の途中のボードで、マスに見せる状態を決める。ボードの状態で完了・現在地のマスはそのまま、巻き戻したマス（api では完了か現在地）は、
 * その場で塗るマス（strandedTileKeys）なら「取り残し」、ほかは「未到達」。鍵・取り残しのマスは api の状態のまま
 */
export const resolveDisplayedTileState = (tile: LearningPathTile, display: PathDisplayState): LearningPathTile["state"] => {
  if (display.completedTileKeys.has(tile.key)) return "completed"
  if (tile.key === display.currentTileKey) return "current"
  if (display.strandedTileKeys.has(tile.key)) return "stranded"
  if (tile.state === "completed" || tile.state === "current") return "upcoming"
  return tile.state
}

/**
 * ユニットのマスのうち、ボードの状態で完了になっている数を数える
 */
export const countDisplayedCompletedTiles = (unit: LearningPathUnit, display: PathDisplayState): number =>
  unit.tiles.filter(tile => display.completedTileKeys.has(tile.key)).length

/**
 * 歩の順の中に、ルミが跳んでユニットを終える歩（その場で塗る歩を除く）があるかを返す
 */
export const hasLumiCelebration = (plan: JumpPlan): boolean => plan.steps.some(step => step.completesUnitKey !== null && !step.isInPlace)

/**
 * 演出で終えたマス・ユニットと次のマスを伝える、読み上げの文を作る。演出が無ければ空文字
 */
export const buildCelebrationAnnouncement = ({ plan, units }: { plan: JumpPlan, units: LearningPathUnit[] }): string => {
  const lastStep = plan.steps.at(-1)
  if (!lastStep) return ""
  const tilesByKey = new Map(units.flatMap(unit => unit.tiles.map(tile => [tile.key, tile] as const)))
  const completedCount = plan.instantTileKeys.length + plan.instantStrandedTileKeys.length + plan.steps.length
  const completedText = completedCount === 1
    ? `『${tilesByKey.get(lastStep.fromTileKey)?.title}』を完了しました。`
    : `${completedCount} つのマスを完了しました。`
  /**
   * まとめて色を変えたマスで終えたユニットも読み上げる
   */
  const plannedTileKeys = [...plan.instantTileKeys, ...plan.instantStrandedTileKeys, ...plan.steps.map(step => step.fromTileKey)]
  const unitByCompletingTileKey = findUnitCompletingTiles({ pendingTileKeys: plannedTileKeys, units })
  const unitTexts = plannedTileKeys.flatMap((key) => {
    const unit = unitByCompletingTileKey.get(key)
    return unit ? [`ユニット ${unit.order}『${unit.title}』を終えました。`] : []
  })
  const nextTile = lastStep.toTileKey === null ? undefined : tilesByKey.get(lastStep.toTileKey)
  const nextText = nextTile ? `次は『${nextTile.title}』です。` : "すべてのマスを終えました。"
  return `${completedText}${unitTexts.join("")}${nextText}`
}

/**
 * ユニットの最後の蛍籠の状態を決める。開く演出の途中なら opening、api が完了としたユニットで、ボードの状態で全部のマスが完了なら open、それ以外は closed
 */
export const resolveCageState = ({
  display,
  isOpening,
  unit,
}: {
  display: PathDisplayState
  isOpening: boolean
  unit: LearningPathUnit
}): "closed" | "open" | "opening" => {
  if (isOpening) return "opening"
  /**
   * 演出の途中は、ユニットの演出待ちのマスを巻き戻している間は閉じておく
   */
  return unit.is_completed && unit.tiles.every(tile => display.completedTileKeys.has(tile.key)) ? "open" : "closed"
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
