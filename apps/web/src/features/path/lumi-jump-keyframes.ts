import type { TilePoint } from "@/features/path/path-layout"

/**
 * lift は外側の箱（直線）からの持ち上げの最大
 */
export type JumpVector = {
  dx: number
  dy: number
  lift: number
}

/**
 * ルミの入れ子の箱ごとの keyframes。mover は横と直線の縦、hop は弧の持ち上げ、squash は足元を支点の伸び縮み、
 * idle と jump は 2 枚の絵の不透明度。全部を 1 つの時計（LUMI_JUMP_MS）で動かす
 */
export type LumiJumpKeyframes = {
  hop: Keyframe[]
  idle: Keyframe[]
  jump: Keyframe[]
  mover: Keyframe[]
  shadow: Keyframe[]
  squash: Keyframe[]
}

export const LUMI_JUMP_MS = 960

export const LUMI_TAKEOFF_MS = 160

export const LUMI_LANDING_MS = 680

/**
 * 弧の頂点の時刻（APEX_RATIO）に、高いほうのマスの足の位置からどれだけ上にいるか。跳ぶ間の最高点ではない（calculateLumiJumpRise）
 */
const JUMP_APEX_MARGIN = 40

/**
 * 弧の頂点の、飛ぶ区間（踏み切りから着地）の中の割合
 */
const APEX_RATIO = 0.48

const TAKEOFF_OFFSET = LUMI_TAKEOFF_MS / LUMI_JUMP_MS

const LANDING_OFFSET = LUMI_LANDING_MS / LUMI_JUMP_MS

const EASE_CROUCH = "cubic-bezier(0.3, 0, 0.6, 1)"

const EASE_FALL = "cubic-bezier(0.6, 0, 0.8, 0.4)"

const EASE_IN_OUT = "cubic-bezier(0.42, 0, 0.58, 1)"

export const EASE_OUT_SOFT = "cubic-bezier(0.2, 0.8, 0.2, 1)"

const EASE_RISE = "cubic-bezier(0.2, 0.6, 0.35, 1)"

/**
 * ルミの横の動き。光る点線も同じ曲線で手前から延ばす
 */
export const EASE_TRAVEL = "cubic-bezier(0.45, 0, 0.55, 1)"

const calculateFlightOffset = (ratio: number): number => TAKEOFF_OFFSET + (LANDING_OFFSET - TAKEOFF_OFFSET) * ratio

const calculateLandingOffset = (ratio: number): number => LANDING_OFFSET + (1 - LANDING_OFFSET) * ratio

const buildScale = (x: number, y: number): string => `scale(${x}, ${y})`

/**
 * 踏み切りと着地の同じ offset に 2 つの値を置き、間を補わずに段で切り替える
 */
const buildPoseOpacity = (isJumpPose: boolean): Keyframe[] => {
  const [ground, air] = isJumpPose ? [0, 1] : [1, 0]
  return [
    { offset: 0, opacity: ground },
    { offset: TAKEOFF_OFFSET, opacity: ground },
    { offset: TAKEOFF_OFFSET, opacity: air },
    { offset: LANDING_OFFSET, opacity: air },
    { offset: LANDING_OFFSET, opacity: ground },
    { offset: 1, opacity: ground },
  ]
}

/**
 * 弧の箱は直線からの持ち上げなので、頂点（高いほうの足 + 40px）と、直線の頂点の時刻の点との差を持ち上げる。
 * 下のマスへ跳ぶときも頂点が始点より下にならない
 */
export const calculateJumpVector = ({ from, to }: { from: TilePoint, to: TilePoint }): JumpVector => {
  const dy = to.y - from.y
  return { dx: to.x - from.x, dy, lift: dy * APEX_RATIO + Math.max(0, -dy) + JUMP_APEX_MARGIN }
}

export const buildLumiJumpKeyframes = ({ dx, dy, lift }: JumpVector): LumiJumpKeyframes => {
  const apexOffset = calculateFlightOffset(APEX_RATIO)
  const start = "translate(0px, 0px)"
  const end = `translate(${dx}px, ${dy}px)`
  return {
    hop: [
      { offset: 0, transform: "translateY(0px)" },
      { easing: EASE_RISE, offset: TAKEOFF_OFFSET, transform: "translateY(0px)" },
      { easing: EASE_FALL, offset: apexOffset, transform: `translateY(${-lift}px)` },
      { offset: LANDING_OFFSET, transform: "translateY(0px)" },
      { offset: 1, transform: "translateY(0px)" },
    ],
    idle: buildPoseOpacity(false),
    jump: buildPoseOpacity(true),
    mover: [
      { offset: 0, transform: start },
      { easing: EASE_TRAVEL, offset: TAKEOFF_OFFSET, transform: start },
      { offset: LANDING_OFFSET, transform: end },
      { offset: 1, transform: end },
    ],
    shadow: [
      { offset: 0, opacity: 1, transform: "scale(1)" },
      { offset: TAKEOFF_OFFSET, opacity: 1, transform: "scale(1)" },
      { offset: apexOffset, opacity: 0.35, transform: "scale(0.45)" },
      { offset: LANDING_OFFSET, opacity: 1, transform: "scale(1)" },
      { offset: 1, opacity: 1, transform: "scale(1)" },
    ],
    squash: [
      { easing: EASE_CROUCH, offset: 0, transform: buildScale(1, 1) },
      { easing: EASE_IN_OUT, offset: TAKEOFF_OFFSET, transform: buildScale(1.12, 0.84) },
      { easing: EASE_IN_OUT, offset: calculateFlightOffset(0.25), transform: buildScale(0.92, 1.1) },
      { easing: EASE_IN_OUT, offset: calculateFlightOffset(0.6), transform: buildScale(1, 1) },
      { easing: EASE_OUT_SOFT, offset: LANDING_OFFSET, transform: buildScale(0.96, 1.05) },
      { easing: EASE_OUT_SOFT, offset: calculateLandingOffset(0.25), transform: buildScale(1.12, 0.86) },
      { easing: EASE_OUT_SOFT, offset: calculateLandingOffset(0.62), transform: buildScale(0.98, 1.04) },
      { offset: 1, transform: buildScale(1, 1) },
    ],
  }
}

const readNumbers = (value: unknown): number[] => String(value).match(/-?\d*\.?\d+/g)?.map(Number) ?? []

/**
 * cubic-bezier の y を、時間の割合 x から二分法で解く。曲線の無い区間は直線
 */
const buildEasing = (easing: string | undefined): (progress: number) => number => {
  const [x1, y1, x2, y2] = readNumbers(easing)
  if (y2 === undefined) return progress => progress
  const calculateBezier = (t: number, p1: number, p2: number): number => 3 * p1 * t * (1 - t) ** 2 + 3 * p2 * t ** 2 * (1 - t) + t ** 3
  return (progress) => {
    let low = 0
    let high = 1
    for (let step = 0; step < 40; step += 1) {
      const middle = (low + high) / 2
      if (calculateBezier(middle, x1, x2) < progress) low = middle
      else high = middle
    }
    return calculateBezier((low + high) / 2, y1, y2)
  }
}

/**
 * transform の最後の数（translate と scale の縦）を読む。Web Animations と同じく、keyframe の easing はその keyframe から次の keyframe までにかかる
 */
const sampleTransformY = (frames: Keyframe[], offset: number): number => {
  const readY = (frame: Keyframe): number => readNumbers(frame.transform).at(-1) ?? 0
  const nextIndex = frames.findIndex(frame => (frame.offset ?? 0) > offset)
  if (nextIndex === -1) return readY(frames[frames.length - 1])
  if (nextIndex === 0) return readY(frames[0])
  const from = frames[nextIndex - 1]
  const to = frames[nextIndex]
  const fromOffset = from.offset ?? 0
  const progress = (offset - fromOffset) / ((to.offset ?? 1) - fromOffset)
  return readY(from) + (readY(to) - readY(from)) * buildEasing(from.easing)(progress)
}

/**
 * 跳ぶ間に、ルミの絵の上端が始点から最も上がる高さ。上がり（EASE_RISE）が横と縦の移動（EASE_TRAVEL）より先に進むので、
 * 下のマスへ跳ぶと頂点の時刻の高さより上がる。伸びると足を支点に上端が上がるので、支点から上端までの高さ（headHeight）を掛けて足す
 */
export const calculateLumiJumpRise = ({ headHeight, keyframes }: { headHeight: number, keyframes: LumiJumpKeyframes }): number =>
  Math.max(...Array.from({ length: LUMI_JUMP_MS + 1 }, (_, index) => {
    const offset = index / LUMI_JUMP_MS
    const footRise = -(sampleTransformY(keyframes.mover, offset) + sampleTransformY(keyframes.hop, offset))
    return footRise + (sampleTransformY(keyframes.squash, offset) - 1) * headHeight
  }))
