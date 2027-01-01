"use client"

import { type RefObject, useEffect, useState } from "react"

import { lightStreakChip } from "@/components/features/streak/light-streak-chip"
import { streakHudHold } from "@/components/features/streak/streak-hud-hold"
import { resolveStreakLampDelay, STREAK_LAMP_MS } from "@/features/streak/streak-lamp"

/**
 * 連続日数の行の明かりの形。unlit は消えた明かりと前の日の日数、lighting は明かりが灯って日数がめくれる途中、lit は灯った明かりと今の日数
 */
export type StreakLampPhase = "lighting" | "lit" | "unlit"

/**
 * 完了の区画の出る順の中で、連続日数の行の明かりを灯す時刻を、区画を出した時刻（shownAtRef）から数えて決め、今の明かりの形を返す。
 * shouldLight の間はナビの HUD の連続学習日数の札を前の値のまま止め、灯り終えたら解いて、札に出す値が替わったときに札の明かりを灯す。
 * shouldLight でないときと、灯し始める時刻を過ぎてから shouldLight になったときは、灯った形にする
 */
export function useStreakLamp(shouldLight: boolean, shownAtRef: RefObject<number | null>): StreakLampPhase {
  const [stage, setStage] = useState<"done" | "lighting" | "waiting">("waiting")
  const isHolding = shouldLight && stage !== "done"

  // 完了の後の描き直しでナビの札が新しい値を受け取っても、灯り終えるまで前の値のまま出す
  useEffect(() => {
    if (!isHolding) return
    streakHudHold.hold()
    return () => streakHudHold.release()
  }, [isHolding])

  useEffect(() => {
    if (!isHolding) return
    const delayMs = resolveStreakLampDelay(performance.now() - (shownAtRef.current ?? performance.now()))
    let endTimer: number | undefined
    const startTimer = window.setTimeout(() => {
      // 灯し始める時刻を過ぎてから灯すと区画の出る順の 2 秒のうちに灯り終えないので、灯した形にする
      if (delayMs === null) {
        setStage("done")
        return
      }
      setStage("lighting")
      endTimer = window.setTimeout(() => {
        // ナビの札の新しい値は完了の後の再描画で届き、灯り終えるより遅れることがあるので、灯り終えたときではなく値が替わったときに灯す
        streakHudHold.markLanded(lightStreakChip)
        setStage("done")
      }, STREAK_LAMP_MS)
    }, delayMs ?? 0)
    return () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(endTimer)
    }
  }, [isHolding, shownAtRef])

  if (!shouldLight || stage === "done") return "lit"
  return stage === "lighting" ? "lighting" : "unlit"
}
