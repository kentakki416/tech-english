import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

type Grade = ReviewVocabularyCardRequest["grade"]

/**
 * 離したときに答える、動かした量（px）。向きの札もこの量で不透明度 1 になる
 */
const ANSWER_DISTANCE_PX = 96

/**
 * 離したときに答える、離す直前の速さ（px/ms）
 */
const ANSWER_SPEED_PX_PER_MS = 0.5

/**
 * 動かした量をこの数で割った値を傾き（度）にする
 */
const TILT_DIVISOR = 20

const MAX_TILT_DEG = 12

/**
 * 押しただけ（カードをめくり直す）と見なす、動かした量の上限（px）
 */
const TAP_SLOP_PX = 8

/**
 * 離す直前の速さを、この時間（ms）の間の動きから求める
 */
const SPEED_WINDOW_MS = 100

/**
 * 指（マウス）の横の位置と、その時刻（ms）
 */
export type CardSwipeSample = { time: number, x: number }

/**
 * value を min 以上 max 以下に収めて返す
 */
const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max)

/**
 * カードを横に動かした量（px。右が正）から、カードの傾き（度）を返す。右へ動かすと右回りに傾き、左右とも MAX_TILT_DEG で止まる
 */
export const calculateCardSwipeTilt = (offsetX: number): number => clamp(offsetX / TILT_DIVISOR, -MAX_TILT_DEG, MAX_TILT_DEG)

/**
 * カードを横に動かした量（px。右が正）から、答えの向きの札の不透明度（0〜1）を返す。右へ動かすと覚えた、左へ動かすとまだの札が、
 * ANSWER_DISTANCE_PX で 1 になる
 */
export const calculateCardSwipeLabelOpacity = (offsetX: number): Record<Grade, number> => ({
  forgot: clamp(-offsetX / ANSWER_DISTANCE_PX, 0, 1),
  remembered: clamp(offsetX / ANSWER_DISTANCE_PX, 0, 1),
})

/**
 * カードを横に動かした量（px）が、押しただけと見なす幅を超えたかを返す
 */
export const isBeyondTapSlop = (offsetX: number): boolean => Math.abs(offsetX) > TAP_SLOP_PX

/**
 * 指の位置の記録 samples の後ろに sample を足し、sample から SPEED_WINDOW_MS より前の記録を捨てて返す
 */
export const appendCardSwipeSample = (samples: CardSwipeSample[], sample: CardSwipeSample): CardSwipeSample[] => [
  ...samples.filter(item => sample.time - item.time <= SPEED_WINDOW_MS),
  sample,
]

/**
 * 指の位置の記録（appendCardSwipeSample で作ったもの）の最初から最後までの、横の速さ（px/ms。右が正）を返す。記録が 1 つ以下か、最初と最後の時刻が同じなら 0
 */
export const calculateCardSwipeSpeed = (samples: CardSwipeSample[]): number => {
  const first = samples.at(0)
  const last = samples.at(-1)
  if (!first || !last || last.time === first.time) return 0
  return (last.x - first.x) / (last.time - first.time)
}

/**
 * 離したときの、カードを横に動かした量（px）と離す直前の速さ（px/ms）から、答え（右は覚えた、左はまだ）を返す。
 * 量が ANSWER_DISTANCE_PX を超えたか、動かした向きへの速さが ANSWER_SPEED_PX_PER_MS を超えたら答え、どちらでもなければ null（真ん中へ戻す）
 */
export const decideCardSwipeGrade = ({ offsetX, speedPxPerMs }: { offsetX: number, speedPxPerMs: number }): Grade | null => {
  if (offsetX === 0) return null
  const direction = Math.sign(offsetX)
  const isFarEnough = Math.abs(offsetX) > ANSWER_DISTANCE_PX
  const isFastEnough = Math.sign(speedPxPerMs) === direction && Math.abs(speedPxPerMs) > ANSWER_SPEED_PX_PER_MS
  if (!isFarEnough && !isFastEnough) return null
  return direction > 0 ? "remembered" : "forgot"
}
