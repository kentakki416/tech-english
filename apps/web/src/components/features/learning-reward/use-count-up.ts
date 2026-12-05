"use client"

import { useEffect, useState } from "react"

import { calculateCountUpValue, COUNT_UP_DURATION_MS } from "@/features/xp/count-up"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

/**
 * target が変わったら 0 から数え直す。動きを減らす設定では最初から target を返す
 */
export function useCountUp(target: number): number {
  const isReducedMotion = usePrefersReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (isReducedMotion) return
    let frame = 0
    const startedAt = performance.now()
    const step = (now: number) => {
      const next = calculateCountUpValue({ durationMs: COUNT_UP_DURATION_MS, elapsedMs: now - startedAt, target })
      setValue(next)
      if (next < target) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [isReducedMotion, target])

  return isReducedMotion ? target : value
}
