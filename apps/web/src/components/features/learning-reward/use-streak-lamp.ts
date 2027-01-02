"use client"

import { type RefObject, useEffect, useState } from "react"

import { lightStreakChip } from "@/components/features/streak/light-streak-chip"
import { streakHudHold } from "@/components/features/streak/streak-hud-hold"
import { measureMsSinceCompletionShown } from "@/features/learning-reward/completion-elapsed"
import { resolveStreakLampDelay, STREAK_LAMP_MS } from "@/features/streak/streak-lamp"

/**
 * 連続日数の行の明かりの形。unlit は消えた明かりと前の日の日数、lighting は明かりが灯って日数がめくれる途中、lit は灯った明かりと今の日数
 */
export type StreakLampPhase = "lighting" | "lit" | "unlit"

/**
 * 完了の区画の出る順の中で、連続日数の行の明かりを灯す時刻を、区画を出した時刻（shownAtRef）から数えて決め、今の明かりの形（phase）を返す。
 * shouldLight の間はナビの HUD の連続学習日数の札を前の値のまま止め、灯り終えたら解いて、札に出す値が替わったときに札の明かりを灯す。
 * shouldLight でないときと、灯し始める時刻を過ぎてから shouldLight になったときは、灯った形にする。後の方は isLightingSkipped も返す。
 * 明かりを灯す動きをし終えたら、その後 shouldLight でなくなっても hasLit を返す
 */
export function useStreakLamp(shouldLight: boolean, shownAtRef: RefObject<number | null>): { hasLit: boolean, isLightingSkipped: boolean, phase: StreakLampPhase } {
  const [stage, setStage] = useState<"done" | "lighting" | "skipped" | "waiting">("waiting")
  const isHolding = shouldLight && (stage === "waiting" || stage === "lighting")

  // 完了の後の描き直しでナビの札が新しい値を受け取っても、灯り終えるまで前の値のまま出す
  useEffect(() => {
    if (!isHolding) return
    streakHudHold.hold()
    return () => streakHudHold.release()
  }, [isHolding])

  useEffect(() => {
    if (!isHolding) return
    const delayMs = resolveStreakLampDelay(measureMsSinceCompletionShown(shownAtRef.current))
    // 灯し始める時刻を過ぎてから灯すと区画の出る順（STREAK_LAMP_COMPLETION_MS）のうちに灯り終えないので、灯した形にする
    if (delayMs === null) {
      const skipTimer = window.setTimeout(() => setStage("skipped"), 0)
      return () => window.clearTimeout(skipTimer)
    }
    const startTimer = window.setTimeout(() => setStage("lighting"), delayMs)
    // 灯し始めのタイマーの中で予約すると、長いタスクで灯し始めが遅れた分だけ灯り終えるのも遅れ、出る順（STREAK_LAMP_COMPLETION_MS）の終わりで消えて札の明かりが灯らないので、
    // 灯り終える時刻も区画を出した時刻から数えて別に予約する
    const endTimer = window.setTimeout(() => {
      // ナビの札の新しい値は完了の後の再描画で届き、灯り終えるより遅れることがあるので、灯り終えたときではなく値が替わったときに灯す
      streakHudHold.markLanded(lightStreakChip)
      setStage("done")
    }, delayMs + STREAK_LAMP_MS)
    return () => {
      window.clearTimeout(startTimer)
      window.clearTimeout(endTimer)
    }
  }, [isHolding, shownAtRef])

  const isLit = !shouldLight || stage === "done" || stage === "skipped"
  return {
    hasLit: stage === "done",
    isLightingSkipped: stage === "skipped",
    phase: isLit ? "lit" : stage === "lighting" ? "lighting" : "unlit",
  }
}
