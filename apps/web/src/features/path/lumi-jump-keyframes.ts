import { HIGHEST_JUMP_DY, type TilePoint } from "@/features/path/path-layout"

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
 * 弧の頂点の時刻（APEX_RATIO）に、高いほうのマスの足の位置からどれだけ上にいるか（HIGHEST_JUMP_DY より大きく下りる跳びを除く）。跳ぶ間の最高点ではない（calculateLumiJumpRise）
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

/**
 * globals.css の --ease-spring と同じ値（Web Animations の easing は var() を読めない）。着地で 4px 沈んだマスの戻りでも約 1px はねて見えるよう、ease-back（0.4px）でなくこちらを使う
 */
const EASE_SPRING = "cubic-bezier(0.34, 2, 0.64, 1)"

const TILE_LANDING_SINK_PX = 4

/**
 * 押したマスと同じく、80ms で沈んで 180ms で戻る
 */
const TILE_LANDING_SINK_DOWN_MS = 80

const TILE_LANDING_SINK_RETURN_MS = 180

export const TILE_LANDING_SINK_MS = TILE_LANDING_SINK_DOWN_MS + TILE_LANDING_SINK_RETURN_MS

/**
 * 着いたマスがルミを受け止める動き（TILE_LANDING_SINK_MS の 1 つの時計）の keyframes を作る。sink（マスとルミの層）は TILE_LANDING_SINK_PX 沈んでから少し行き過ぎて戻り、
 * floorShadow（マスの床の影）は同じ量を逆向きに動かして床に残す
 */
export const buildTileLandingKeyframes = (): { floorShadow: Keyframe[], sink: Keyframe[] } => {
  /**
   * 下向き（direction が 1）か上向き（-1）に TILE_LANDING_SINK_PX 動いて戻る keyframes を作る
   */
  const buildDip = (direction: 1 | -1): Keyframe[] => [
    { easing: "ease-out", offset: 0, transform: "translateY(0px)" },
    { easing: EASE_SPRING, offset: TILE_LANDING_SINK_DOWN_MS / TILE_LANDING_SINK_MS, transform: `translateY(${direction * TILE_LANDING_SINK_PX}px)` },
    { offset: 1, transform: "translateY(0px)" },
  ]
  return { floorShadow: buildDip(-1), sink: buildDip(1) }
}

/**
 * 飛ぶ区間（踏み切りから着地まで）の中の割合（ratio）を、跳ぶ動き全体の中の offset（0〜1）にする
 */
const calculateFlightOffset = (ratio: number): number => TAKEOFF_OFFSET + (LANDING_OFFSET - TAKEOFF_OFFSET) * ratio

/**
 * 着地してから終わりまでの区間の中の割合（ratio）を、跳ぶ動き全体の中の offset（0〜1）にする
 */
const calculateLandingOffset = (ratio: number): number => LANDING_OFFSET + (1 - LANDING_OFFSET) * ratio

/**
 * transform の scale の値（`scale(x, y)`）を作る
 */
const buildScale = (x: number, y: number): string => `scale(${x}, ${y})`

/**
 * ルミの立つ絵（isJumpPose が false）か跳ぶ絵（true）の不透明度の keyframes を作る。跳ぶ絵は踏み切りから着地までだけ、立つ絵はそれ以外で見せる。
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
 * ルミがマスからマスへ跳ぶときの、横と縦の移動（dx・dy）と弧の持ち上げ（lift）を求める。弧の頂点は高いほうのマスの足の位置から JUMP_APEX_MARGIN 上にし、
 * 下のマスへ跳ぶときも頂点が始点より下にならない。ただし HIGHEST_JUMP_DY より大きく下りる跳び（ユニットをまたぐ跳び）は、持ち上げを HIGHEST_JUMP_DY の跳びと同じにし、頂点の時刻には始点より下にいる
 */
export const calculateJumpVector = ({ from, to }: { from: TilePoint, to: TilePoint }): JumpVector => {
  const dy = to.y - from.y
  /**
   * 弧の箱は直線からの持ち上げなので、頂点と、直線の上で頂点の時刻にいる点との差を持ち上げる
   */
  /**
   * 見出しの分だけ遠い跳びで持ち上げを距離に比例して増やすと、頂点が 1 つ前のマスの横まで戻って見えるので、下りの長さは直線の縦の移動で受け持つ
   */
  const liftDy = Math.min(dy, HIGHEST_JUMP_DY)
  return { dx: to.x - from.x, dy, lift: liftDy * APEX_RATIO + Math.max(0, -dy) + JUMP_APEX_MARGIN }
}

/**
 * ルミが 1 マス跳ぶ動きの keyframes を、入れ子の箱ごと（横と直線の縦・弧の持ち上げ・伸び縮み・影・2 枚の絵の不透明度）に作る。
 * 踏み切りまでかがみ、弧を描いて飛び、着地で縮んでから戻る
 */
export const buildLumiJumpKeyframes = ({ dx, dy, lift }: JumpVector): LumiJumpKeyframes => {
  const apexOffset = calculateFlightOffset(APEX_RATIO)
  const startTransform = "translate(0px, 0px)"
  const endTransform = `translate(${dx}px, ${dy}px)`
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
      { offset: 0, transform: startTransform },
      { easing: EASE_TRAVEL, offset: TAKEOFF_OFFSET, transform: startTransform },
      { offset: LANDING_OFFSET, transform: endTransform },
      { offset: 1, transform: endTransform },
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

/**
 * 値（transform や cubic-bezier の文字）に含まれる数を、出てきた順に返す
 */
const readNumbers = (value: unknown): number[] => String(value).match(/-?\d*\.?\d+/g)?.map(Number) ?? []

/**
 * keyframe の easing（cubic-bezier）を、時間の割合から進みの割合を返す関数にする。y は時間の割合 x から二分法で解き、easing が無い区間は直線にする
 */
const buildEasing = (easing: string | undefined): (progress: number) => number => {
  const [x1, y1, x2, y2] = readNumbers(easing)
  if (y2 === undefined) return progress => progress
  /**
   * 始点 0・終点 1・制御点 p1 と p2 の 3 次ベジェ曲線の、媒介変数 t での座標を返す
   */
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
 * keyframes の offset の時点の、transform の縦の値（translate と scale の縦。transform の最後の数）を、前後の keyframe から easing で補って求める。
 * Web Animations と同じく、keyframe の easing はその keyframe から次の keyframe までにかかる
 */
const sampleTransformY = (frames: Keyframe[], offset: number): number => {
  /**
   * keyframe の transform の最後の数（縦の値）を返す。無ければ 0
   */
  const readY = (frame: Keyframe): number => readNumbers(frame.transform).at(-1) ?? 0
  const nextIndex = frames.findIndex(frame => (frame.offset ?? 0) > offset)
  if (nextIndex === -1) return readY(frames[frames.length - 1])
  if (nextIndex === 0) return readY(frames[0])
  const fromFrame = frames[nextIndex - 1]
  const toFrame = frames[nextIndex]
  const fromOffset = fromFrame.offset ?? 0
  const progress = (offset - fromOffset) / ((toFrame.offset ?? 1) - fromOffset)
  return readY(fromFrame) + (readY(toFrame) - readY(fromFrame)) * buildEasing(fromFrame.easing)(progress)
}

/**
 * 跳ぶ間に、ルミの絵の上端が始点から最も上がる高さを、1 ミリ秒ごとに keyframes を読んで求める。
 * 足の上がり（横と直線の縦・弧の持ち上げ）に、伸びた分（縦の scale − 1）× 支点から上端までの高さ（headHeight）を足す
 */
export const calculateLumiJumpRise = ({ headHeight, keyframes }: { headHeight: number, keyframes: LumiJumpKeyframes }): number =>
  Math.max(...Array.from({ length: LUMI_JUMP_MS + 1 }, (_, index) => {
    const offset = index / LUMI_JUMP_MS
    /**
     * 上がり（EASE_RISE）が横と縦の移動（EASE_TRAVEL）より先に進み、下のマスへ跳ぶと頂点の時刻の高さより上がるので、頂点の時刻だけでなく全部の時刻を見る
     */
    const footRise = -(sampleTransformY(keyframes.mover, offset) + sampleTransformY(keyframes.hop, offset))
    /**
     * 伸びると足を支点に上端が上がるので、支点から上端までの高さを掛けて足す
     */
    return footRise + (sampleTransformY(keyframes.squash, offset) - 1) * headHeight
  }))
