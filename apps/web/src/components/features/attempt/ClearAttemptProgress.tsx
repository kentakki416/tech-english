"use client"

import { useEffect } from "react"

import { removeAttemptProgress } from "@/features/attempt/attempt-progress"

/**
 * 何も表示せず、描画したときに、この挑戦の端末に保存した途中経過（localStorage）を消す
 */
export function ClearAttemptProgress({ attemptId }: { attemptId: number }) {
  useEffect(() => {
    removeAttemptProgress(attemptId)
  }, [attemptId])
  return null
}
