import { EASE_OUT_SOFT } from "@/features/path/lumi-jump-keyframes"

/**
 * 「Lv N」の札が出て縮み、力をためる長さ。この時刻に札がはじけ、光の粒・効果音を出し、ナビの HUD のレベルを次のレベルに替える
 */
export const LEVEL_UP_BURST_MS = 360

/**
 * 札が出てから、はじけて落ち着くまで
 */
export const LEVEL_UP_CHIP_MS = 900

/**
 * はじけた後に「レベルアップ」の字が出るまで
 */
const LEVEL_UP_LABEL_MS = 300

/**
 * ナビの HUD のレベルの輪が満ちた形を、はじけた後に消していく長さ
 */
const LEVEL_RING_FILL_FADE_MS = 240

/**
 * 演出の全部（はじけた後の光の粒が消えるまで）が終わる時刻。節目の扱いの 2 秒に収める
 */
export const LEVEL_UP_DURATION_MS = 1500

const BURST_OFFSET = LEVEL_UP_BURST_MS / LEVEL_UP_CHIP_MS

/**
 * 札の動き（出る → 縦につぶれて力をためる → 大きくはじける → 小さく揺れて落ち着く）。動かすのは transform と opacity だけ
 */
const CHIP_KEYFRAMES: Keyframe[] = [
  { easing: EASE_OUT_SOFT, offset: 0, opacity: 0, transform: "scale(0.4)" },
  { easing: "ease-in", offset: 0.2, opacity: 1, transform: "scale(1)" },
  { easing: EASE_OUT_SOFT, offset: BURST_OFFSET, transform: "scale(0.86, 0.74)" },
  { easing: "ease-in-out", offset: 0.58, transform: "scale(1.3)" },
  { easing: "ease-in-out", offset: 0.8, transform: "scale(0.95)" },
  { offset: 1, opacity: 1, transform: "scale(1)" },
]

/**
 * 札の後ろの光。ためる間に集まって明るくなり、はじけると広がって消える
 */
const GLOW_KEYFRAMES: Keyframe[] = [
  { offset: 0, opacity: 0, transform: "scale(0.6)" },
  { easing: EASE_OUT_SOFT, offset: BURST_OFFSET, opacity: 0.8, transform: "scale(0.85)" },
  { easing: EASE_OUT_SOFT, offset: 0.58, opacity: 1, transform: "scale(1.5)" },
  { offset: 1, opacity: 0, transform: "scale(1.8)" },
]

/**
 * 「レベルアップ」の字が、左から少し滑りながら現れる
 */
const LABEL_KEYFRAMES: Keyframe[] = [
  { opacity: 0, transform: "translateX(-6px)" },
  { opacity: 1, transform: "translateX(0)" },
]

/**
 * ナビの HUD のレベルの輪に重ねた、満ちた輪の不透明度。ためる間に満ち、はじけた後に消える
 */
const RING_FILL_KEYFRAMES: Keyframe[] = [
  { offset: 0, opacity: 0 },
  { offset: LEVEL_UP_BURST_MS / (LEVEL_UP_BURST_MS + LEVEL_RING_FILL_FADE_MS), opacity: 1 },
  { offset: 1, opacity: 0 },
]

/**
 * レベルが上がった演出の、要素ごとの動き（Web Animations の keyframes と options）。どれも止まった後は要素の静的なスタイル（最後の形）に戻る
 */
export const LEVEL_UP_ANIMATIONS = {
  chip: { keyframes: CHIP_KEYFRAMES, options: { duration: LEVEL_UP_CHIP_MS, fill: "backwards" } },
  glow: { keyframes: GLOW_KEYFRAMES, options: { duration: LEVEL_UP_CHIP_MS } },
  label: { keyframes: LABEL_KEYFRAMES, options: { delay: LEVEL_UP_BURST_MS, duration: LEVEL_UP_LABEL_MS, easing: EASE_OUT_SOFT, fill: "backwards" } },
  ringFill: { keyframes: RING_FILL_KEYFRAMES, options: { duration: LEVEL_UP_BURST_MS + LEVEL_RING_FILL_FADE_MS } },
} satisfies Record<string, { keyframes: Keyframe[], options: KeyframeAnimationOptions }>
