"use client"

import { useEffect, useState } from "react"

import { calculateCountUpValue, COUNT_UP_DURATION_MS } from "@/features/xp/count-up"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

/**
 * target が変わったら、delayMs 待ってから 0 から数え直す。isAnimated が false（開き直し・押して飛ばした後）か、
 * 動きを減らす設定では、最初から target を返す
 */
export function useCountUp(target: number, { delayMs = 0, isAnimated = true }: { delayMs?: number, isAnimated?: boolean } = {}): number {
  const isReducedMotion = usePrefersReducedMotion()
  const isCounting = isAnimated && !isReducedMotion
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!isCounting) return
    let frame = 0
    const startedAt = performance.now() + delayMs
    const step = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setValue(next)
      if (next < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [delayMs, isCounting, target])

  return isCounting ? value : target
}
