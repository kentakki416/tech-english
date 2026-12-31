"use client"

import { useEffect, useRef } from "react"

import { useHeldHudValue } from "@/components/features/navigation/hud-hold"
import type { XpLevel } from "@/features/xp/xp-level"

import { bumpXpChip } from "./fly-xp-particles"
import { xpHudHold } from "./xp-hud-hold"
import { XpChip } from "./XpChip"

/**
 * ref に xpHudHold.registerChip と書くと、react-hooks/refs の lint が描画中に ref を読んだとみなして止めるので、モジュールの直下で名前を付けて渡す
 */
const registerHudXpChip = xpHudHold.registerChip

/**
 * ナビの HUD に出す XP の札（XpChip）。xpHudHold が止めている間は止める前の累計とレベルの輪のまま出し、解けたら新しい値に替える。
 * 札の要素を xpHudHold に覚えさせ、粒が着いた印があれば、出す累計が替わったときに画面に描かれた札をふくらませる
 */
export function HudXpChip({ isStacked = false, level, total }: { isStacked?: boolean, level: XpLevel | null, total: number }) {
  const shownTotal = useHeldHudValue(xpHudHold, total)
  const shownLevel = useHeldHudValue(xpHudHold, level)
  const previousShownTotalRef = useRef(shownTotal)

  useEffect(() => {
    if (previousShownTotalRef.current === shownTotal) return
    previousShownTotalRef.current = shownTotal
    const shownChip = xpHudHold.findShownChip()
    if (xpHudHold.consumeLanding() && shownChip) bumpXpChip(shownChip)
  }, [shownTotal])

  return <XpChip ref={registerHudXpChip} isStacked={isStacked} level={shownLevel} total={shownTotal} />
}
