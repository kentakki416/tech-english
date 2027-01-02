import { EASE_OUT_SOFT } from "@/features/path/lumi-jump-keyframes"

/**
 * 完了の区画を出してから粒を飛ばし始めるまで。得た XP の札（左から 2 番目か 3 番目）の数え上げが 9 割を過ぎ、
 * 札がふくらみ終わるまでが区画の出る順（CompletionHero の COMPLETION_DURATION_MS）に収まる時刻
 */
export const XP_FLIGHT_START_MS = 820

export const XP_FLIGHT_PARTICLE_COUNT = 5

/**
 * 粒 1 つが飛び立ってから札に着くまで
 */
export const XP_FLIGHT_PARTICLE_MS = 320

/**
 * 粒を 1 つずつ飛び立たせる間隔
 */
export const XP_FLIGHT_STAGGER_MS = 20

/**
 * 着いた札が 1 回ふくらんで戻るまで
 */
export const XP_LANDING_BUMP_MS = 180

/**
 * 完了の区画を出してから、最後の粒が札に着いて札がふくらみ終わるまで
 */
export const XP_FLIGHT_END_MS = XP_FLIGHT_START_MS + XP_FLIGHT_STAGGER_MS * (XP_FLIGHT_PARTICLE_COUNT - 1) + XP_FLIGHT_PARTICLE_MS + XP_LANDING_BUMP_MS

/**
 * はじけたときに粒が散る距離（px）
 */
const BURST_DISTANCE_PX = 26

/**
 * 札へ向かう動きの緩急。吸い込まれるように速くなる
 */
const TRAVEL_EASING = "cubic-bezier(0.55, 0, 0.75, 0.2)"

/**
 * 区画を出してから経った時間（elapsedMs）から、粒を飛ばし始めるまでの待ちを返す。飛ばし始める時刻を過ぎていたら null
 */
export const resolveXpFlightDelay = (elapsedMs: number): number | null =>
  elapsedMs <= XP_FLIGHT_START_MS ? XP_FLIGHT_START_MS - Math.max(0, elapsedMs) : null

/**
 * index 番目の粒の動き（Web Animations の keyframes）を返す。得た XP の数の中心から、粒ごとに 72 度ずつ違う向きへはじけ、
 * 札の中心（数の中心から x・y だけ離れた所）へ向かって小さくなる。動かすのは transform と opacity だけ
 */
export const buildXpFlightKeyframes = ({ index, x, y }: { index: number, x: number, y: number }): Keyframe[] => {
  const radians = ((index * 360) / XP_FLIGHT_PARTICLE_COUNT - 90) * (Math.PI / 180)
  const burstX = Math.round(Math.cos(radians) * BURST_DISTANCE_PX)
  const burstY = Math.round(Math.sin(radians) * BURST_DISTANCE_PX)
  return [
    { easing: EASE_OUT_SOFT, offset: 0, opacity: 0, transform: "translate(0px, 0px) scale(0.4)" },
    { easing: TRAVEL_EASING, offset: 0.3, opacity: 1, transform: `translate(${burstX}px, ${burstY}px) scale(1)` },
    { offset: 1, opacity: 0.9, transform: `translate(${Math.round(x)}px, ${Math.round(y)}px) scale(0.6)` },
  ]
}

/**
 * index 番目の粒が飛び立つまでの待ち
 */
export const calculateXpFlightParticleDelay = (index: number): number => index * XP_FLIGHT_STAGGER_MS
