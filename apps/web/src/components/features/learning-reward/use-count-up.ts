"use client"

import { useEffect, useState } from "react"

import { calculateCountUpValue, COUNT_UP_DURATION_MS } from "@/features/xp/count-up"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

/**
 * 数を 0 から target まで数え上げて見せるときの、今の値を返す。target が変わったら、delayMs 待ってから 0 から数え直す。
 * isAnimated が false か、動きを減らす設定では、最初から target を返す
 */
export function useCountUp(target: number, { delayMs = 0, isAnimated = true }: { delayMs?: number, isAnimated?: boolean } = {}): number {
  const isReducedMotion = usePrefersReducedMotion()
  const isCounting = isAnimated && !isReducedMotion
  const [countedValue, setCountedValue] = useState(0)

  useEffect(() => {
    if (!isCounting) return
    let frame = 0
    const startedAt = performance.now() + delayMs
    /**
     * 始めてからの時間で今の値を出して描き、target に届くまで次のフレームでまた数える
     */
    const advanceCount = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setCountedValue(next)
      if (next < target) frame = requestAnimationFrame(advanceCount)
    }
    frame = requestAnimationFrame(advanceCount)
    return () => cancelAnimationFrame(frame)
  }, [delayMs, isCounting, target])

  return isCounting ? countedValue : target
}
