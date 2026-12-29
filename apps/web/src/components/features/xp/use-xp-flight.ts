"use client"

import { type RefObject, useEffect, useRef, useState } from "react"

import { resolveXpFlightDelay } from "@/features/xp/xp-flight"
import { usePrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import { bumpXpChip, flyXpParticles } from "./fly-xp-particles"
import { xpHudHold } from "./hud-hold"

/**
 * 得た XP の数に付ける印。粒はこの要素の中心から飛び立つ
 */
export const XP_FLIGHT_SOURCE_ATTRIBUTE = "data-xp-flight-source"

/**
 * 完了の区画の出る順の中で、得た XP の数（区画 sectionRef の中の XP_FLIGHT_SOURCE_ATTRIBUTE の要素）から XP の札へ光の粒を飛ばし、着いたら札をふくらませる。
 * target が hud ならナビの HUD の XP の札へ飛ばし、着くまで札を前の値のまま止める。chip なら chipRef の札へ飛ばす。
 * 動かさないとき（isMoving が false・動きを減らす設定・得た XP が 0・飛ばす先が無い）は飛ばさない。
 * 返す値は、粒がまだ着いていない（札を前の値で出しておく）か
 */
export function useXpFlight({
  chipRef,
  earned,
  isMoving,
  sectionRef,
  target,
}: {
  chipRef: RefObject<HTMLElement | null>
  earned: number
  isMoving: boolean
  sectionRef: RefObject<HTMLElement | null>
  target: "chip" | "hud" | null
}): boolean {
  const isReducedMotion = usePrefersReducedMotion()
  const [isLanded, setIsLanded] = useState(false)
  const shownAtRef = useRef<number | null>(null)
  const isFlying = isMoving && !isReducedMotion && earned > 0 && target !== null && !isLanded

  /**
   * 得た XP が区画を出した後に分かる（earned が後から 0 でなくなる）ときも、飛ばし始める時刻を区画を出した時刻から数える
   */
  useEffect(() => {
    shownAtRef.current = performance.now()
  }, [])

  /**
   * 完了の後の描き直しでナビの札が新しい値を受け取っても、粒が着くまで前の値のまま出す
   */
  useEffect(() => {
    if (!isFlying || target !== "hud") return
    xpHudHold.hold()
    return () => xpHudHold.release()
  }, [isFlying, target])

  useEffect(() => {
    if (!isFlying) return
    let cancelFlight: (() => void) | null = null
    const delayMs = resolveXpFlightDelay(performance.now() - (shownAtRef.current ?? performance.now()))
    const timer = window.setTimeout(() => {
      const source = sectionRef.current?.querySelector(`[${XP_FLIGHT_SOURCE_ATTRIBUTE}]`)
      const chip = target === "hud" ? xpHudHold.findShownChip() : chipRef.current
      /**
       * 飛ばし始める時刻を過ぎてから飛ばすと区画の出る順の 1.5 秒のうちに着かないので、飛ばさずに札を最後の値にする
       */
      if (delayMs === null || !source || !chip) {
        setIsLanded(true)
        return
      }
      cancelFlight = flyXpParticles({
        from: source,
        onLand: () => {
          bumpXpChip(chip)
          setIsLanded(true)
        },
        to: chip,
      })
    }, delayMs ?? 0)
    return () => {
      window.clearTimeout(timer)
      cancelFlight?.()
    }
  }, [chipRef, isFlying, sectionRef, target])

  return isFlying
}
