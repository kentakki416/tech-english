export const COUNT_UP_DURATION_MS = 600

/**
 * 数字を 0 から target まで数え上げる動きの、elapsedMs の時点の値を返す。最初は速く、最後はゆっくり増え（3 次の減速）、
 * durationMs を過ぎたら target を返す
 */
export const calculateCountUpValue = ({
  durationMs,
  elapsedMs,
  target,
}: {
  durationMs: number
  elapsedMs: number
  target: number
}): number => {
  if (durationMs <= 0 || elapsedMs >= durationMs) return target
  if (elapsedMs <= 0) return 0
  const progress = elapsedMs / durationMs
  return Math.round(target * (1 - (1 - progress) ** 3))
}
