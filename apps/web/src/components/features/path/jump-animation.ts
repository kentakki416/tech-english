import type { JumpStep } from "@/features/path/jump-sequence"
import {
  buildLumiJumpKeyframes,
  buildTileLandingKeyframes,
  calculateJumpVector,
  calculateLumiJumpRise,
  EASE_OUT_SOFT,
  EASE_TRAVEL,
  LUMI_JUMP_MS,
  LUMI_LANDING_MS,
  LUMI_TAKEOFF_MS,
  TILE_LANDING_SINK_MS,
} from "@/features/path/lumi-jump-keyframes"
import { calculateStepRevealTarget, isSpanInside, LUMI_APEX_TOP_GAP, PATH_LUMI_HEAD_HEIGHT, type TilePoint } from "@/features/path/path-layout"
import { defineClassNames } from "@/libs/class-names"
import { TOP_NAV_BAR_ID } from "@/libs/nav-bars"

/**
 * 跳ぶ時計の踏み切り・着地・終わりに呼ぶ。飛ばしたとき（finish）も、この順に続けて呼ぶ
 */
export type JumpCallbacks = {
  onLand: () => void
  onSettle: () => void
  onTakeoff: () => void
}

type LumiPart = "fading" | "glow" | "hop" | "idle" | "jump" | "layer" | "mover" | "shadow" | "squash"

type LumiParts = Record<Exclude<LumiPart, "fading" | "glow" | "jump">, HTMLElement> & { glow: HTMLElement | null, jump: HTMLElement | null }

const LIGHT_MS = 360

const BURST_MS = 420

const SPARK_MS = 480

const REDUCED_FADE_MS = 120

const LUMI_POSE_FADE_MS = 200

const REDUCED_LIGHT_MS = 200

/**
 * 跳ぶ間のルミの重なりの順。縮めた帯（z-25）より前、上のバー（z-30）より後ろ
 */
const JUMPING_LUMI_Z_INDEX = 26

const LANDING_SPARK_COUNT = 6

const LANDING_SPARK_RADIUS = 34

/**
 * 滑らかに送るスクロールの終わり（scrollend）を待つ上限。scrollend の無いブラウザでも、ここで先へ進む
 */
const SCROLL_END_TIMEOUT_MS = 1000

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

/**
 * アニメーションが終わるか取り消されるまで待つ。アニメーションが無ければすぐに戻る
 */
const waitForAnimation = async (animation: Animation | undefined): Promise<void> =>
  animation ? animation.finished.then(() => undefined, () => undefined) : Promise.resolve()

/**
 * アニメーションを作れたか（undefined でないか）を判定する
 */
const isAnimation = (animation: Animation | undefined): animation is Animation => animation !== undefined

/**
 * 終わりのある動きか（繰り返しの回数が Infinity でないか）を判定する
 */
const isFiniteAnimation = (animation: Animation): boolean =>
  // 繰り返す動き（現在地の輪の脈打ちなど）は、finish すると例外になり、待つと終わらないので除く
  animation.effect?.getComputedTiming().iterations !== Infinity

/**
 * ボードの中から、tileKey のマスの要素を探す。無ければ null
 */
const queryTile = (board: HTMLElement, tileKey: string): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-tile-key="${tileKey}"]`)

/**
 * ボードの中から、tileKey のマスのユニットの蛍籠（ユニットの最後のマスに載る）の要素を探す。無ければ null
 */
const queryUnitCage = (board: HTMLElement, tileKey: string): Element | null =>
  queryTile(board, tileKey)?.parentElement?.querySelector("[data-firefly-cage]") ?? null

/**
 * ボードの中から、ルミの部品（data-lumi-part）の要素を探す。無ければ null
 */
const queryLumiPart = (board: HTMLElement, part: LumiPart): HTMLElement | null =>
  board.querySelector<HTMLElement>(`[data-lumi-part="${part}"]`)

/**
 * 跳ぶのに使うルミの部品（重なりの順を持つ箱・動かす箱・跳ねる箱・つぶれる箱・影・idle と jump の絵・床の光の輪）をまとめて探す。jump の絵と光の輪のほかに 1 つでも無ければ null
 */
const queryLumiParts = (board: HTMLElement): LumiParts | null => {
  const hop = queryLumiPart(board, "hop")
  const idle = queryLumiPart(board, "idle")
  const layer = queryLumiPart(board, "layer")
  const mover = queryLumiPart(board, "mover")
  const shadow = queryLumiPart(board, "shadow")
  const squash = queryLumiPart(board, "squash")
  if (!hop || !idle || !layer || !mover || !shadow || !squash) return null
  return { glow: queryLumiPart(board, "glow"), hop, idle, jump: queryLumiPart(board, "jump"), layer, mover, shadow, squash }
}

/**
 * 部品の中の img が読み込み済みで、描ける（幅が 0 でない）かを判定する
 */
const isImageReady = (part: HTMLElement): boolean => {
  const image = part.querySelector("img")
  return Boolean(image?.complete && image.naturalWidth > 0)
}

/**
 * マスの中心に、ルミの足のずれ（マスの data 属性）を足した、ルミが立つ点を画面の座標で返す
 */
const readStandPoint = (tile: HTMLElement): TilePoint => {
  // 画面の幅でマスの位置が変わるので、跳ぶたびに測る
  const rect = tile.getBoundingClientRect()
  return {
    x: rect.left + rect.width / 2 + Number(tile.dataset.lumiStandX ?? 0),
    y: rect.top + rect.height / 2 + Number(tile.dataset.lumiStandY ?? 0),
  }
}

/**
 * 要素にかかっているアニメーションをすべて取り消す。要素が null なら何もしない
 */
const cancelAnimations = (element: Element | null) => {
  for (const animation of element?.getAnimations() ?? []) animation.cancel()
}

/**
 * 同じタスクで作ったアニメーションの startTime を startTime（省くと今の時刻）にそろえ、1 つの時計にする
 */
const startTogether = (animations: Animation[], startTime: CSSNumberish | null = document.timeline.currentTime) => {
  for (const animation of animations) animation.startTime = startTime
}

/**
 * マスの塗りの層を、足元から円を広げて黄緑に塗る。isReduced のときは広げずに不透明度で現す。塗りの層が無ければ undefined を返す
 */
const animateTileLight = (tile: HTMLElement, isReduced: boolean, delay = 0): Animation | undefined =>
  tile.querySelector("[data-tile-part=\"light\"]")?.animate(
    isReduced
      ? [{ clipPath: LIGHT_SHOWN, opacity: 0 }, { clipPath: LIGHT_SHOWN, opacity: 1 }]
      : [{ clipPath: LIGHT_HIDDEN }, { clipPath: LIGHT_SHOWN }],
    { delay, duration: isReduced ? REDUCED_LIGHT_MS : LIGHT_MS, easing: EASE_OUT_SOFT, fill: "forwards" },
  )

/**
 * ボードの中から、tileKey のマスから出る光る点線のマスクの線を探す。無ければ null
 */
const queryConnectorReveal = (board: HTMLElement, tileKey: string): Element | null =>
  board.querySelector(`[data-connector-reveal="${tileKey}"]`)

/**
 * tileKey のマスから次のマスへの光る点線を、踏み切りから着地までの間に手前から現す
 */
const animateConnector = (board: HTMLElement, tileKey: string): Animation | undefined =>
  queryConnectorReveal(board, tileKey)?.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    { delay: LUMI_TAKEOFF_MS, duration: LUMI_LANDING_MS - LUMI_TAKEOFF_MS, easing: EASE_TRAVEL, fill: "forwards" },
  )

/**
 * マスに光の輪を足し、踏み切りの時刻から広げて消す。消え終わったら輪の要素を外す
 */
const animateBurst = (tile: HTMLElement): Animation => {
  const burstRing = document.createElement("span")
  burstRing.className = BURST_CLASS
  tile.append(burstRing)
  const animation = burstRing.animate(
    [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.55)" }],
    { delay: LUMI_TAKEOFF_MS, duration: BURST_MS, easing: EASE_OUT_SOFT },
  )
  void waitForAnimation(animation).then(() => burstRing.remove())
  return animation
}

/**
 * 着地したマスから、光の粒を真上を中心に扇形に飛ばして消し、消え終わった粒の要素を外す
 */
const emitLandingSparks = (tile: HTMLElement) => {
  for (let index = 0; index < LANDING_SPARK_COUNT; index += 1) {
    const spark = document.createElement("span")
    spark.className = SPARK_CLASS
    tile.append(spark)
    const degrees = -90 + (index - (LANDING_SPARK_COUNT - 1) / 2) * (LANDING_SPARK_SPREAD_DEGREES / (LANDING_SPARK_COUNT - 1))
    const radians = (degrees * Math.PI) / 180
    const distance = LANDING_SPARK_RADIUS + (index % 2) * 12
    void waitForAnimation(spark.animate(
      [
        { opacity: 1, transform: "translate(0, 0) scale(1)" },
        { opacity: 0, transform: `translate(${Math.cos(radians) * distance}px, ${Math.sin(radians) * distance}px) scale(0.4)` },
      ],
      { duration: SPARK_MS, easing: EASE_OUT_SOFT },
    )).then(() => spark.remove())
  }
}

/**
 * 着いたマス（tile）とルミの層（lumiLayer）を startTime から一緒に沈めて戻し、ルミの足をマスの面に乗せたままにする。マスの床の影（after）は逆向きに動かして床に残す
 */
const animateLandingSink = ({ lumiLayer, startTime, tile }: { lumiLayer: HTMLElement, startTime: CSSNumberish | null, tile: HTMLElement }) => {
  const keyframes = buildTileLandingKeyframes()
  const timing: KeyframeAnimationOptions = { duration: TILE_LANDING_SINK_MS }
  startTogether([
    tile.animate(keyframes.sink, timing),
    tile.animate(keyframes.floorShadow, { ...timing, pseudoElement: "::after" }),
    lumiLayer.animate(keyframes.sink, timing),
  ], startTime)
}

/**
 * ボードの中の終わりのある動き（ルミ・マス・点線・籠の CSS・光の粒）を最後の状態にする
 */
export const finishBoardAnimations = (board: HTMLElement) => {
  for (const animation of board.getAnimations({ subtree: true }).filter(isFiniteAnimation)) animation.finish()
}

/**
 * tileKeys のマスを、円を広げずに不透明度でいっせいに黄緑に塗り、全部塗り終わるまで待つ
 */
export const playInstantLights = async (board: HTMLElement, tileKeys: string[]): Promise<void> => {
  await Promise.all(tileKeys.map(async (tileKey) => {
    const tile = queryTile(board, tileKey)
    return waitForAnimation(tile ? animateTileLight(tile, true) : undefined)
  }))
}

/**
 * tileKeys のマスの塗りの層の動きを取り消す。完了の状態のマスなら、塗りの層を外しても見た目は変わらない
 */
export const clearTileLights = (board: HTMLElement, tileKeys: string[]) => {
  for (const tileKey of tileKeys) cancelAnimations(queryTile(board, tileKey)?.querySelector("[data-tile-part=\"light\"]") ?? null)
}

/**
 * ルミの jump の絵の読み込み（decode）が終わるまで待つ。jump の絵が無いときと、読めなかったときは待たずに戻る
 */
export const waitForJumpPose = async (board: HTMLElement): Promise<void> => {
  const image = queryLumiPart(board, "jump")?.querySelector("img")
  return image ? image.decode().catch(() => undefined) : Promise.resolve()
}

/**
 * tileKey のマスのユニットの蛍籠の、CSS の開く動きが終わるのを待つ Promise を返す。動きを取れなければ null
 */
export const waitForCageOpen = (board: HTMLElement, tileKey: string): Promise<void> | null => {
  const cage = queryUnitCage(board, tileKey)
  const animations = cage?.getAnimations({ subtree: true }).filter(isFiniteAnimation) ?? []
  return animations.length === 0 ? null : Promise.all(animations.map(waitForAnimation)).then(() => undefined)
}

/**
 * ボードのルミが from から to へ跳ぶ間に、絵の上端が始点から最も上がる高さ（px）を返す
 */
export const calculatePathLumiJumpRise = ({ from, to }: { from: TilePoint, to: TilePoint }): number =>
  calculateLumiJumpRise({
    headHeight: PATH_LUMI_HEAD_HEIGHT,
    keyframes: buildLumiJumpKeyframes(calculateJumpVector({ from, to })),
  })

/**
 * ルミが fromTile から toTile へ跳ぶ間の頭の最高点（画面の上からの px。top）と、頭を見せてよい上端（allowedTop。上のバーの下端から LUMI_APEX_TOP_GAP 下）を、
 * 画面の要素から測って返す。ルミが無ければ undefined
 */
const readLumiApex = ({ board, fromTile, toTile }: { board: HTMLElement, fromTile: HTMLElement, toTile: HTMLElement }): { allowedTop: number, top: number } | undefined => {
  const mover = queryLumiPart(board, "mover")
  if (!mover) return undefined
  const rise = calculatePathLumiJumpRise({ from: readStandPoint(fromTile), to: readStandPoint(toTile) })
  // 上のバーは 640px 以上では出さず（display: none）、大きさが 0 になる
  const topBarBottom = document.getElementById(TOP_NAV_BAR_ID)?.getBoundingClientRect().bottom ?? 0
  // 跳ぶ間のルミは縮めた帯より前に出るので、頭は縮めた帯に重なってよく、上のバーの下まで見せればよい
  return { allowedTop: Math.max(0, topBarBottom) + LUMI_APEX_TOP_GAP, top: mover.getBoundingClientRect().top - rise }
}

/**
 * 1 歩で塗るマス（tileKey）とその前にまとめて塗るマス（instantTileKeys）と、isCompletingUnit なら tileKey のユニットの籠が開くところと、
 * ルミが跳ぶ歩（jump）なら着くマスと跳ぶ間の頭の最高点（動きを減らす設定では弧を描かないので数えない）を見せるスクロールの位置を、画面の要素から測って返す。
 * それらが画面（上下のバーと縮めた帯の scroll-margin を除く。ルミの頭は上のバーの下まで）に入っている・tileKey のマスが無いときは null
 */
export const readStepRevealTarget = ({
  board,
  instantTileKeys,
  isCompletingUnit,
  isReduced,
  jump,
  tileKey,
}: {
  board: HTMLElement
  instantTileKeys: string[]
  isCompletingUnit: boolean
  isReduced: boolean
  /**
   * ルミが跳ぶ歩なら、着くマス（toTileKey。その場で跳ぶときは null）
   */
  jump: { toTileKey: string | null } | null
  tileKey: string
}): number | null => {
  const tile = queryTile(board, tileKey)
  if (!tile) return null
  const cage = isCompletingUnit ? queryUnitCage(board, tileKey) : null
  const tileRects = [tile, ...instantTileKeys.flatMap(key => queryTile(board, key) ?? [])].map(element => element.getBoundingClientRect())
  const landingTile = (jump?.toTileKey ? queryTile(board, jump.toTileKey) : null) ?? tile
  const tileStyle = getComputedStyle(tile)
  return calculateStepRevealTarget({
    cage: cage?.getBoundingClientRect() ?? null,
    isCageOpening: !isReduced,
    jump: jump === null
      ? undefined
      : {
        apex: isReduced ? undefined : readLumiApex({ board, fromTile: tile, toTile: landingTile }),
        landing: landingTile.getBoundingClientRect(),
      },
    maxScrollY: document.documentElement.scrollHeight - window.innerHeight,
    scrollY: window.scrollY,
    tile: { bottom: Math.max(...tileRects.map(rect => rect.bottom)), top: Math.min(...tileRects.map(rect => rect.top)) },
    visible: {
      bottom: window.innerHeight - (Number.parseFloat(tileStyle.scrollMarginBottom) || 0),
      top: Number.parseFloat(tileStyle.scrollMarginTop) || 0,
    },
  })
}

/**
 * ボードの次の 1 マスのカードの主要ボタンが、画面（上下のバーと縮めた帯の scroll-margin を除く）に全部入っているかを返す。主要ボタンが無ければ true
 */
export const isNextCardActionInView = (board: HTMLElement): boolean => {
  const action = board.querySelector("[data-next-card-side] [data-next-card-action]")
  if (!action) return true
  const actionStyle = getComputedStyle(action)
  return isSpanInside(action.getBoundingClientRect(), {
    bottom: window.innerHeight - (Number.parseFloat(actionStyle.scrollMarginBottom) || 0),
    top: Number.parseFloat(actionStyle.scrollMarginTop) || 0,
  })
}

/**
 * 画面を top の位置へ送り、送り終わるまで待つ。isInstant ならすぐに送って戻る
 */
export const scrollWindowTo = async ({ isInstant, top }: { isInstant: boolean, top: number }): Promise<void> => {
  if (isInstant) {
    window.scrollTo({ behavior: "instant", top })
    return
  }
  const listening = new AbortController()
  const scrollEnded = new Promise<void>(resolve => window.addEventListener("scrollend", () => resolve(), { once: true, signal: listening.signal }))
  window.scrollTo({ behavior: "smooth", top })
  await Promise.race([scrollEnded, new Promise<void>(resolve => window.setTimeout(resolve, SCROLL_END_TIMEOUT_MS))])
  listening.abort()
}

/**
 * ルミを step の元のマスから次のマスへ跳ばす 1 歩を動かし、踏み切り・着地・終わりで callbacks を呼ぶ。960ms の 1 つの時計で、ルミの部品（床の光の輪を含む）と、160ms 遅れのマスの塗り・光の輪・点線を同時に動かし、
 * 着地では着いたマスから光の粒を飛ばし、着いたマスとルミを一緒に沈めて戻す。跳ぶ間はルミを縮めた帯より前に出す。部品が見つからなければ動かさずに callbacks だけを順に呼ぶ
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
  const lumiParts = queryLumiParts(board)
  if (!fromTile || !lumiParts) {
    callbacks.onTakeoff()
    callbacks.onLand()
    callbacks.onSettle()
    return
  }
  const toTile = (step.toTileKey === null ? null : queryTile(board, step.toTileKey)) ?? fromTile
  const keyframes = buildLumiJumpKeyframes(calculateJumpVector({ from: readStandPoint(fromTile), to: readStandPoint(toTile) }))
  const timing: KeyframeAnimationOptions = { duration: LUMI_JUMP_MS, fill: "forwards" }
  const moverAnimation = lumiParts.mover.animate(keyframes.mover, timing)
  // jump の絵が読めていなければ 2 枚を切り替えず、idle のまま跳ぶ（ルミが消えるコマを出さない）
  const poseAnimations = lumiParts.jump && isImageReady(lumiParts.jump)
    ? [lumiParts.idle.animate(keyframes.idle, timing), lumiParts.jump.animate(keyframes.jump, timing)]
    : []
  const lumiAnimations = [
    moverAnimation,
    // 跳ぶ間はルミを縮めた帯より前に出す。跳ぶ前に送る位置は頭が縮めた帯に重なるところまで許すので、帯の裏に頭が入らないようにする
    lumiParts.layer.animate([{ zIndex: JUMPING_LUMI_Z_INDEX }, { zIndex: JUMPING_LUMI_Z_INDEX }], timing),
    lumiParts.hop.animate(keyframes.hop, timing),
    lumiParts.squash.animate(keyframes.squash, timing),
    lumiParts.shadow.animate(keyframes.shadow, timing),
    ...poseAnimations,
    // 床の光の輪は跳ねず、動かす箱と同じ時間と曲線で床を滑る
    ...(lumiParts.glow ? [lumiParts.glow.animate(keyframes.mover, timing)] : []),
  ]
  // 踏み切りと着地は同じ時計の空のアニメーションの終わりで知らせ、setTimeout で時刻を合わせない
  const takeoff = lumiParts.mover.animate([], { duration: LUMI_TAKEOFF_MS })
  const landing = lumiParts.mover.animate([], { duration: LUMI_LANDING_MS })
  startTogether([
    ...lumiAnimations,
    takeoff,
    landing,
    animateBurst(fromTile),
    ...[animateTileLight(fromTile, false, LUMI_TAKEOFF_MS), animateConnector(board, step.fromTileKey)].filter(isAnimation),
  ])

  await waitForAnimation(takeoff)
  callbacks.onTakeoff()

  await waitForAnimation(landing)
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  cancelAnimations(queryConnectorReveal(board, step.fromTileKey))
  // 現在地になったマスはボタンからリンクに替わって作り直されるので、取り直す。飛ばしたとき（時計が終わっている）は足さない
  const landedTile = queryTile(board, step.toTileKey ?? step.fromTileKey)
  if (landedTile && moverAnimation.playState !== "finished") {
    emitLandingSparks(landedTile)
    const jumpStartTime = moverAnimation.startTime
    animateLandingSink({
      lumiLayer: lumiParts.layer,
      // onLand でマスを描き直す間にコマが遅れても、ルミがつぶれ始める着地の時刻から沈める（今の時刻から始めると、遅れた分だけルミの後に沈む）
      startTime: typeof jumpStartTime === "number" ? jumpStartTime + LUMI_LANDING_MS : document.timeline.currentTime,
      tile: landedTile,
    })
  }

  await waitForAnimation(moverAnimation)
  callbacks.onSettle()
  // onSettle でルミを着いたマスに描き直した後に外す。同じタスクの中なので、元の位置に戻るコマは描かれない
  for (const animation of lumiAnimations) animation.cancel()
}

/**
 * 替える前のルミの絵（fading の部品）を不透明度で消し、消え終わるまで待つ
 */
export const fadeOutLumiPose = async (board: HTMLElement): Promise<void> =>
  // 不透明度だけを変えるので、動きを減らす設定でも同じに消す
  waitForAnimation(queryLumiPart(board, "fading")?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: LUMI_POSE_FADE_MS, easing: "ease-out", fill: "forwards" }))

/**
 * 動きを減らす設定で 1 歩を進める。ルミを消して（踏み切り）、元のマスを黄緑に塗り（着地）、ルミを次のマスに現す（終わり）の順に callbacks を呼ぶ。
 * 3 つの動きを順に作るので、飛ばした後（isSkipped が true）は次の動きを作らずに最後の状態にする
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
  await waitForAnimation(queryLumiPart(board, "mover")?.animate(
    [{ opacity: 1 }, { opacity: 0 }],
    { duration: REDUCED_FADE_MS, fill: "forwards" },
  ))
  callbacks.onTakeoff()
  if (fromTile && !isSkipped()) await waitForAnimation(animateTileLight(fromTile, true))
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  callbacks.onSettle()
  const mover = queryLumiPart(board, "mover")
  cancelAnimations(mover)
  if (!isSkipped()) await waitForAnimation(mover?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCED_FADE_MS }))
}

/**
 * ルミを動かさずに 1 歩を進める。step の元のマスに光の輪を広げて足元から黄緑に塗り（isReduced のときは輪を出さずに不透明度で現す）、
 * 塗り始め（踏み切り）・塗り終わり（着地）・終わりの順に callbacks を呼ぶ。飛ばした後（isSkipped が true）は塗らずに最後の状態にする
 */
export const playInPlaceStep = async ({
  board,
  callbacks,
  isReduced,
  isSkipped,
  step,
}: {
  board: HTMLElement
  callbacks: JumpCallbacks
  isReduced: boolean
  isSkipped: () => boolean
  step: JumpStep
}): Promise<void> => {
  const tile = queryTile(board, step.fromTileKey)
  callbacks.onTakeoff()
  if (tile && !isSkipped()) {
    await Promise.all([isReduced ? undefined : animateBurst(tile), animateTileLight(tile, isReduced)].map(waitForAnimation))
  }
  callbacks.onLand()
  clearTileLights(board, [step.fromTileKey])
  callbacks.onSettle()
}
