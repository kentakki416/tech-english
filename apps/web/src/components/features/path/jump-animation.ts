import type { JumpStep } from "@/features/path/jump-sequence"
import {
  buildLumiJumpKeyframes,
  calculateJumpVector,
  EASE_OUT_SOFT,
  EASE_TRAVEL,
  LUMI_JUMP_MS,
  LUMI_LANDING_MS,
  LUMI_TAKEOFF_MS,
} from "@/features/path/lumi-jump-keyframes"
import type { TilePoint } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"

/**
 * 跳ぶ時計の踏み切り・着地・終わりに呼ぶ。飛ばしたとき（finish）も、この順に続けて呼ぶ
 */
export type JumpCallbacks = {
  onLand: () => void
  onSettle: () => void
  onTakeoff: () => void
}

type LumiPart = "fading" | "hop" | "idle" | "jump" | "mover" | "shadow" | "squash"

type LumiParts = Record<Exclude<LumiPart, "fading" | "jump">, HTMLElement> & { jump: HTMLElement | null }

const LIGHT_MS = 360

const BURST_MS = 420

const SPARK_MS = 480

const TILE_BOUNCE_MS = 260

const REDUCED_FADE_MS = 120

const LUMI_POSE_FADE_MS = 200

const REDUCED_LIGHT_MS = 200

const LANDING_SPARK_COUNT = 6

const LANDING_SPARK_RADIUS = 34

/**
 * 着地の光の粒は真上を中心にこの角度の扇に飛ばす
 */
const LANDING_SPARK_SPREAD_DEGREES = 150

/**
 * マスの足元（上面の下寄り）から塗り広げる
 */
const LIGHT_HIDDEN = "circle(0% at 50% 62%)"

const LIGHT_SHOWN = "circle(100% at 50% 62%)"

/**
 * 光の輪は delay の間に見えないよう、不透明度 0 で置く
 */
const BURST_CLASS = defineClassNames("pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 ring-4 ring-primary-bright")

const SPARK_CLASS = defineClassNames("pointer-events-none absolute top-[calc(50%-10px)] left-1/2 -mt-1 -ml-1 size-2 rounded-full bg-primary-bright shadow-glow-primary-sm")

const waitFor = async (animation: Animation | undefined): Promise<void> =>
  animation ? animation.finished.then(() => undefined, () => undefined) : Promise.resolve()

const isAnimation = (animation: Animation | undefined): animation is Animation => animation !== undefined

/**
 * 繰り返す動き（現在地の輪の脈打ちなど）を除く。finish すると例外になり、待つと終わらないため
 */
const isFiniteAnimation = (animation: Animation): boolean =>
  animation.effect?.getComputedTiming().iterations !== Infinity

const queryTile = (board: HTMLElement, tileKey: string): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)

const queryLumiPart = (board: HTMLElement, part: LumiPart): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-lumi-part="${part}"]`)

const queryLumiParts = (board: HTMLElement): LumiParts | null => {
  const hop = queryLumiPart(board, "hop")
  const idle = queryLumiPart(board, "idle")
  const mover = queryLumiPart(board, "mover")
  const shadow = queryLumiPart(board, "shadow")
  const squash = queryLumiPart(board, "squash")
  if (!hop || !idle || !mover || !shadow || !squash) return null
  return { hop, idle, jump: queryLumiPart(board, "jump"), mover, shadow, squash }
}

const isImageReady = (part: HTMLElement): boolean => {
  const image = part.querySelector("img")
  return Boolean(image?.complete && image.naturalWidth > 0)
}

/**
 * マスの中心に、ルミの足のずれ（マスの data 属性）を足した点。画面の幅でマスの位置が変わるので、跳ぶたびに測る
 */
const readStandPoint = (tile: HTMLElement): TilePoint => {
  const rect = tile.getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2 + Number(tile.dataset.lumiStandX ?? 0),
    y: rect.top + rect.height / 2 + Number(tile.dataset.lumiStandY ?? 0),
  }
}

const cancelAnimations = (element: Element | null) => {
  for (const animation of element?.getAnimations() ?? []) animation.cancel()
}

/**
 * 同じタスクで作ったアニメーションの startTime をそろえ、1 つの時計にする
 */
const startTogether = (animations: Animation[]) => {
  const startTime = document.timeline.currentTime
  for (const animation of animations) animation.startTime = startTime
}

const animateTileLight = (tile: HTMLElement, isReduced: boolean, delay = 0): Animation | undefined =>
  tile.querySelector("[data-tile-part=\"light\"]")?.animate(
    isReduced
      ? [{ clipPath: LIGHT_SHOWN, opacity: 0 }, { clipPath: LIGHT_SHOWN, opacity: 1 }]
      : [{ clipPath: LIGHT_HIDDEN }, { clipPath: LIGHT_SHOWN }],
    { delay, duration: isReduced ? REDUCED_LIGHT_MS : LIGHT_MS, easing: EASE_OUT_SOFT, fill: "forwards" },
  )

const queryConnectorReveal = (board: HTMLElement, tileKey: string): Element | null =>
  board.querySelector(`[data-connector-reveal="${tileKey}"]`)

const animateConnector = (board: HTMLElement, tileKey: string): Animation | undefined =>
  queryConnectorReveal(board, tileKey)?.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { delay: LUMI_TAKEOFF_MS, duration: LUMI_LANDING_MS - LUMI_TAKEOFF_MS, easing: EASE_TRAVEL, fill: "forwards" },
  )

const animateBurst = (tile: HTMLElement): Animation => {
  const burst = document.createElement("span")
  burst.className = BURST_CLASS
  tile.append(burst)
  const animation = burst.animate(
    [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.55)" }],
    { delay: LUMI_TAKEOFF_MS, duration: BURST_MS, easing: EASE_OUT_SOFT },
  )
  void waitFor(animation).then(() => burst.remove())
  return animation
}

const emitLandingSparks = (tile: HTMLElement) => {
  for (let index = 0; index < LANDING_SPARK_COUNT; index += 1) {
    const spark = document.createElement("span")
    spark.className = SPARK_CLASS
    tile.append(spark)
    const degrees = -90 + (index - (LANDING_SPARK_COUNT - 1) / 2) * (LANDING_SPARK_SPREAD_DEGREES / (LANDING_SPARK_COUNT - 1))
    const radians = (degrees * Math.PI) / 180
    const distance = LANDING_SPARK_RADIUS + (index % 2) * 12
    void waitFor(spark.animate(
      [
        { opacity: 1, transform: "translate(0, 0) scale(1)" },
        { opacity: 0, transform: `translate(${Math.cos(radians) * distance}px, ${Math.sin(radians) * distance}px) scale(0.4)` },
      ],
      { duration: SPARK_MS, easing: EASE_OUT_SOFT },
    )).then(() => spark.remove())
  }
}

/**
 * ボードの中の終わりのある動き（ルミ・マス・点線・籠の CSS・光の粒）を最後の状態にする
 */
export const finishBoardAnimations = (board: HTMLElement) => {
  for (const animation of board.getAnimations({ subtree: true }).filter(isFiniteAnimation)) animation.finish()
}

export const playInstantLights = async (board: HTMLElement, tileKeys: string[]): Promise<void> => {
  await Promise.all(tileKeys.map(async (tileKey) => {
    const tile = queryTile(board, tileKey)
    return waitFor(tile ? animateTileLight(tile, true) : undefined)
  }))
}

/**
 * 状態が完了になった後に呼ぶ。塗りの層を外しても、完了の見た目と同じなので変わらない
 */
export const clearTileLights = (board: HTMLElement, tileKeys: string[]) => {
  for (const tileKey of tileKeys) cancelAnimations(queryTile(board, tileKey)?.querySelector("[data-tile-part=\"light\"]") ?? null)
}

/**
 * jump の絵を読めなければ（失敗も）待たずに戻る。読めたかは跳ぶときに見る
 */
export const waitForJumpPose = async (board: HTMLElement): Promise<void> => {
  const image = queryLumiPart(board, "jump")?.querySelector("img")
  return image ? image.decode().catch(() => undefined) : Promise.resolve()
}

/**
 * 籠の CSS の開く動きが終わるのを待つ。動きを取れなければ null
 */
export const waitForCageOpen = (board: HTMLElement, rewardTileKey: string): Promise<void> | null => {
  const cage = queryTile(board, rewardTileKey)?.parentElement?.querySelector("[data-firefly-cage]")
  const animations = cage?.getAnimations({ subtree: true }).filter(isFiniteAnimation) ?? []
  return animations.length === 0 ? null : Promise.all(animations.map(waitFor)).then(() => undefined)
}

/**
 * 960ms の 1 つの時計で、ルミの部品と、160ms 遅れのマスの塗り・光の輪・点線を同時に動かす。
 * 踏み切り（160ms）と着地（680ms）は同じ時計の空のアニメーションの終わりで知らせ、setTimeout で時刻を合わせない
 */
export const playJumpStep = async ({
  board,
  callbacks,
  step,
}: {
  board: HTMLElement
  callbacks: JumpCallbacks
  step: JumpStep
}): Promise<void> => {
  const fromTile = queryTile(board, step.fromTileKey)
  const parts = queryLumiParts(board)
  if (!fromTile || !parts) {
    callbacks.onTakeoff()
    callbacks.onLand()
    callbacks.onSettle()
    return
  }
  const toTile = (step.toTileKey === null ? null : queryTile(board, step.toTileKey)) ?? fromTile
  const keyframes = buildLumiJumpKeyframes(calculateJumpVector({ from: readStandPoint(fromTile), to: readStandPoint(toTile) }))
  const timing: KeyframeAnimationOptions = { duration: LUMI_JUMP_MS, fill: "forwards" }
  const moving = parts.mover.animate(keyframes.mover, timing)
  /**
   * jump の絵が読めていなければ 2 枚を切り替えず、idle のまま跳ぶ（ルミが消えるコマを出さない）
   */
  const poseAnimations = parts.jump && isImageReady(parts.jump)
    ? [parts.idle.animate(keyframes.idle, timing), parts.jump.animate(keyframes.jump, timing)]
    : []
  const lumiAnimations = [
    moving,
    parts.hop.animate(keyframes.hop, timing),
    parts.squash.animate(keyframes.squash, timing),
    parts.shadow.animate(keyframes.shadow, timing),
    ...poseAnimations,
  ]
  const takeoff = parts.mover.animate([], { duration: LUMI_TAKEOFF_MS })
  const landing = parts.mover.animate([], { duration: LUMI_LANDING_MS })
  startTogether([
    ...lumiAnimations,
    takeoff,
    landing,
    animateBurst(fromTile),
    ...[animateTileLight(fromTile, false, LUMI_TAKEOFF_MS), animateConnector(board, step.fromTileKey)].filter(isAnimation),
  ])

  await waitFor(takeoff)
  callbacks.onTakeoff()

  await waitFor(landing)
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  cancelAnimations(queryConnectorReveal(board, step.fromTileKey))
  /**
   * 現在地になったマスはボタンからリンクに替わって作り直されるので、取り直す。飛ばしたとき（時計が終わっている）は足さない
   */
  const landedTile = queryTile(board, step.toTileKey ?? step.fromTileKey)
  if (landedTile && moving.playState !== "finished") {
    emitLandingSparks(landedTile)
    landedTile.animate(
      [{ transform: "translateY(0)" }, { offset: 0.35, transform: "translateY(4px)" }, { transform: "translateY(0)" }],
      { duration: TILE_BOUNCE_MS, easing: "ease-out" },
    )
  }

  await waitFor(moving)
  callbacks.onSettle()
  /**
   * onSettle でルミを着いたマスに描き直した後に外す。同じタスクの中なので、元の位置に戻るコマは描かれない
   */
  for (const animation of lumiAnimations) animation.cancel()
}

/**
 * 不透明度だけを変えるので、動きを減らす設定でも同じに替える
 */
export const fadeOutLumiPose = async (board: HTMLElement): Promise<void> =>
  waitFor(queryLumiPart(board, "fading")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LUMI_POSE_FADE_MS, easing: "ease-out", fill: "forwards" }))

/**
 * 動きを減らす設定：ルミが消え、マスの黄緑が濃くなり、ルミが次のマスに現れる。
 * 3 つの動きを順に作るので、飛ばした後（isSkipped）は次の動きを作らずに最後の状態にする
 */
export const playReducedJumpStep = async ({
  board,
  callbacks,
  isSkipped,
  step,
}: {
  board: HTMLElement
  callbacks: JumpCallbacks
  isSkipped: () => boolean
  step: JumpStep
}): Promise<void> => {
  const fromTile = queryTile(board, step.fromTileKey)
  await waitFor(queryLumiPart(board, "mover")?.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: REDUCED_FADE_MS, fill: "forwards" },
  ))
  callbacks.onTakeoff()
  if (fromTile && !isSkipped()) await waitFor(animateTileLight(fromTile, true))
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  callbacks.onSettle()
  const mover = queryLumiPart(board, "mover")
  cancelAnimations(mover)
  if (!isSkipped()) await waitFor(mover?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED_FADE_MS }))
}
