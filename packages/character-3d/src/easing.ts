export type Easing = (x: number) => number

/**
 * CSS の `cubic-bezier()` と同じ曲線
 */
const createCubicBezier = (x1: number, y1: number, x2: number, y2: number): Easing => {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t
  return (x) => {
    if (x <= 0) return 0
    if (x >= 1) return 1
    let lo = 0
    let hi = 1
    let t = x
    for (let i = 0; i < 48; i++) {
      const v = sampleX(t)
      if (Math.abs(v - x) < 1e-7) break
      if (v < x) lo = t
      else hi = t
      t = (lo + hi) / 2
    }
    return sampleY(t)
  }
}

export const EASINGS = {
  back: createCubicBezier(0.34, 1.56, 0.64, 1),
  crouch: createCubicBezier(0.3, 0, 0.6, 1),
  inOut: createCubicBezier(0.42, 0, 0.58, 1),
  outSoft: createCubicBezier(0.2, 0.8, 0.2, 1),
} as const

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k

export const interpolateKeyframes = (p: number, frames: ReadonlyArray<readonly [number, readonly [number, number]]>, ease: Easing = EASINGS.inOut): [number, number] => {
  const first = frames[0]
  const last = frames[frames.length - 1]
  if (p <= first[0]) return [first[1][0], first[1][1]]
  for (let i = 1; i < frames.length; i++) {
    const [p1, v1] = frames[i]
    const [p0, v0] = frames[i - 1]
    if (p <= p1) {
      const k = ease((p - p0) / (p1 - p0))
      return [lerp(v0[0], v1[0], k), lerp(v0[1], v1[1], k)]
    }
  }
  return [last[1][0], last[1][1]]
}
