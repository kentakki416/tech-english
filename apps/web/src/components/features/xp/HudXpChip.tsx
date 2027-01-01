"use client"

import { useEffect, useRef } from "react"

import { useHeldHudValue } from "@/components/features/navigation/hud-hold"
import type { XpLevel } from "@/features/xp/xp-level"

import { levelHudHold } from "./level-hud-hold"
import { xpHudHold } from "./xp-hud-hold"
import { XpChip } from "./XpChip"

/**
 * 札の要素を xpHudHold と levelHudHold の両方に覚えさせ、両方から外す関数を返す（XpChip の ref に渡すコールバック）
 */
const registerHudXpChip = (element: HTMLElement | null) => {
  const unregisterXpChip = xpHudHold.registerChip(element)
  const unregisterLevelChip = levelHudHold.registerChip(element)
  return () => {
    unregisterXpChip?.()
    unregisterLevelChip?.()
  }
}

/**
 * ナビの HUD に出す XP の札（XpChip）。xpHudHold が止めている間は止める前の累計とレベルの輪のまま出し、解けたら新しい値に替える。
 * levelHudHold が止めている間は、xpHudHold が解けてもレベルの輪だけを止める前のまま出す。
 * 札の要素を両方の入れ物に覚えさせ、出す累計が替わったことを xpHudHold に、出すレベルが替わったことを levelHudHold に知らせる
 */
export function HudXpChip({ isStacked = false, level, total }: { isStacked?: boolean, level: XpLevel | null, total: number }) {
  const shownTotal = useHeldHudValue(xpHudHold, total)
  const levelAfterXpHold = useHeldHudValue(xpHudHold, level)
  const shownLevel = useHeldHudValue(levelHudHold, levelAfterXpHold)
  const shownLevelNumber = shownLevel?.current ?? null
  const previousShownTotalRef = useRef(shownTotal)
  const previousShownLevelNumberRef = useRef(shownLevelNumber)

  useEffect(() => {
    if (previousShownTotalRef.current === shownTotal) return
    previousShownTotalRef.current = shownTotal
    xpHudHold.notifyShownValueChange()
  }, [shownTotal])

  useEffect(() => {
    if (previousShownLevelNumberRef.current === shownLevelNumber) return
    previousShownLevelNumberRef.current = shownLevelNumber
    levelHudHold.notifyShownValueChange()
  }, [shownLevelNumber])

  // ref のコールバックが描画のたびに替わると、React が毎回外して覚え直すので、コンポーネントの外で作った同じ関数を渡す
  return <XpChip ref={registerHudXpChip} isStacked={isStacked} level={shownLevel} total={shownTotal} />
}
