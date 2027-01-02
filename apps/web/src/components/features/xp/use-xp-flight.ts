"use client"

import { type RefObject, useEffect, useState } from "react"

import { measureMsSinceCompletionShown } from "@/features/learning-reward/completion-elapsed"
import { resolveXpFlightDelay } from "@/features/xp/xp-flight"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import { bumpXpChip, flyXpParticles, isElementCenterVisible } from "./fly-xp-particles"
import { xpHudHold } from "./xp-hud-hold"

/**
 * 得た XP の数に付ける印。粒はこの要素の中心から飛び立つ
 */
export const XP_FLIGHT_SOURCE_ATTRIBUTE = "data-xp-flight-source"

/**
 * 完了の区画の出る順の中で、区画を出した時刻（shownAtRef）から数えた時刻に、得た XP の数（区画 sectionRef の中の XP_FLIGHT_SOURCE_ATTRIBUTE の要素）から XP の札へ光の粒を飛ばし、着いたら札をふくらませる。
 * target が hud ならナビの HUD の XP の札へ飛ばし、着くまで札を前の値のまま止め、着いた後に札の累計が替わったときにふくらませる。chip なら chipRef の札へ飛ばす。
 * 動かさないとき（isMoving が false・動きを減らす設定・得た XP が 0・飛ばす先が無い）は飛ばさない。得た XP の数がほかの要素に覆われて見えないときは、粒を出さずに着いたときと同じにする。
 * 返す値は、粒がまだ着いていない（札を前の値で出しておく）か
 */
export function useXpFlight({
  chipRef,
  earned,
  isMoving,
  sectionRef,
  shownAtRef,
  target,
}: {
  chipRef: RefObject<HTMLElement | null>
  earned: number
  isMoving: boolean
  sectionRef: RefObject<HTMLElement | null>
  shownAtRef: RefObject<number | null>
  target: "chip" | "hud" | null
}): boolean {
  const isReducedMotion = usePrefersReducedMotion()
  const [isLanded, setIsLanded] = useState(false)
  const isFlying = isMoving && !isReducedMotion && earned > 0 && target !== null && !isLanded

  // 完了の後の描き直しでナビの札が新しい値を受け取っても、粒が着くまで前の値のまま出す
  useEffect(() => {
    if (!isFlying || target !== "hud") return
    xpHudHold.hold()
    return () => xpHudHold.release()
  }, [isFlying, target])

  useEffect(() => {
    if (!isFlying) return
    let cancelFlight: (() => void) | null = null
    const delayMs = resolveXpFlightDelay(measureMsSinceCompletionShown(shownAtRef.current))
    const timer = window.setTimeout(() => {
      const source = sectionRef.current?.querySelector(`[${XP_FLIGHT_SOURCE_ATTRIBUTE}]`)
      const chip = target === "hud" ? xpHudHold.findShownChip() : chipRef.current
      // 飛ばし始める時刻を過ぎてから飛ばすと区画の出る順（CompletionHero の COMPLETION_DURATION_MS）のうちに着かないので、飛ばす元か先が無いときと同じく、飛ばさずに札を最後の値にする
      if (delayMs === null || !source || !chip) {
        setIsLanded(true)
        return
      }
      /**
       * 粒が札に着いたことにして、札を新しい値にしてふくらませる
       */
      const landOnChip = () => {
        // ナビの札の新しい累計は完了の後の再描画で届き、粒が着くより遅れることがあるので、着いたときではなく累計が替わったときにふくらませる
        if (target === "hud") xpHudHold.markLanded(bumpXpChip)
        else bumpXpChip(chip)
        setIsLanded(true)
      }
      // 低い窓では得た XP の数が張り付く主要ボタンの帯や下のタブの裏にあり、そこから飛ばすとボタンやタブから粒が湧いて見えるので、粒を出さない
      if (!isElementCenterVisible(source)) {
        landOnChip()
        return
      }
      cancelFlight = flyXpParticles({ from: source, onLand: landOnChip, to: chip })
    }, delayMs ?? 0)
    return () => {
      window.clearTimeout(timer)
      cancelFlight?.()
    }
  }, [chipRef, isFlying, sectionRef, shownAtRef, target])

  return isFlying
}
