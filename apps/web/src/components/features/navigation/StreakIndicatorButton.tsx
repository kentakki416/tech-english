"use client"

import { usePathname } from "next/navigation"
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react"

import { useHeldHudValue } from "@/components/features/navigation/hud-hold"
import { RescueExplanation } from "@/components/features/streak/RescueExplanation"
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
import { streakHudHold } from "@/components/features/streak/streak-hud-hold"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { HUD_PRESSABLE_CHIP_CLASS, HUD_SLAB_CHIP_CLASS } from "@/components/ui/hud-chip-class-name"
import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"
import { describeRescuesLeft, type StreakRescueRule } from "@/features/streak/streak-rescue"
import { defineClassNames } from "@/libs/class-names"

import { StreakIndicator } from "./StreakIndicator"

/**
 * side はアイコンだけのサイドバーの下、side-header は広げたサイドバーのロゴの下、top は 640px 未満の上のバー
 */
type StreakIndicatorButtonLayout = "side" | "side-header" | "top"

/**
 * top は枠の位置の基準を印でなく上のバー（sticky）にし、画面の幅いっぱい（左右 16px）に出す。印は上のバーの右寄りにあり、印を基準にすると枠が画面の左の外に出る
 */
const WRAPPER_CLASS: Record<StreakIndicatorButtonLayout, string> = defineClassNames({
  "side": "relative",
  "side-header": "relative",
  "top": "",
})

/**
 * side は、アイコンだけのサイドバーで下の XP の札と幅をそろえるため、札を並びの幅いっぱいに広げる
 */
const CHIP_WIDTH_CLASS: Record<StreakIndicatorButtonLayout, string> = defineClassNames({
  "side": "w-full",
  "side-header": "",
  "top": "",
})

/**
 * side は幅 72px のサイドバーに入らないので、サイドバーの右の外（本文の上）に開く
 */
const EXPLANATION_PLACEMENT_CLASS: Record<StreakIndicatorButtonLayout, string> = defineClassNames({
  "side": "bottom-0 left-full ml-4 w-72",
  "side-header": "top-full left-0 mt-2 w-72",
  "top": "inset-x-4 top-full mt-2",
})

type StreakIndicatorButtonProps = {
  current: number
  hasStudiedToday: boolean
  layout: StreakIndicatorButtonLayout
  rescues: StreakRescueCount & StreakRescueRule
}

/**
 * ナビの連続学習日数の HUD の札。救済の上限が 1 以上なら押せる札（ボタン）にし、押すと救済の残りとしくみの説明を開閉する（開いている間は札を沈めておく）。
 * 上限が 0 なら押せない札にする。Esc で閉じたときは札にフォーカスを戻す。外を押したときとページが移ったときも閉じる。
 * streakHudHold が止めている間は止める前の日数・今日学習したか・救済の残りのまま出し、解けたら新しい値に替える。
 * 札の要素を streakHudHold に覚えさせ、今日学習したかの表示が替わったことを streakHudHold に知らせる
 */
export function StreakIndicatorButton({ current, hasStudiedToday, layout, rescues }: StreakIndicatorButtonProps) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [previousPathname, setPreviousPathname] = useState(pathname)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const slabRef = useRef<HTMLSpanElement>(null)
  const explanationId = useId()
  const shownCurrent = useHeldHudValue(streakHudHold, current)
  const shownHasStudiedToday = useHeldHudValue(streakHudHold, hasStudiedToday)
  const shownRescues = useHeldHudValue(streakHudHold, rescues)
  const previousShownHasStudiedTodayRef = useRef(shownHasStudiedToday)
  const isPressable = shownRescues.max > 0

  if (previousPathname !== pathname) {
    setPreviousPathname(pathname)
    setIsOpen(false)
  }

  useEffect(() => {
    if (!isOpen) return
    /**
     * 印と説明の外を押したら、説明を閉じる
     */
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (wrapperRef.current?.contains(event.target as Node)) return
      setIsOpen(false)
    }
    document.addEventListener("pointerdown", closeOnOutsidePointer)
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer)
  }, [isOpen])

  useEffect(() => streakHudHold.registerChip(isPressable ? buttonRef.current : slabRef.current), [isPressable])

  // 札の明かりの点は今日学習したかで灯るので、その表示が替わったときに知らせる
  useEffect(() => {
    if (previousShownHasStudiedTodayRef.current === shownHasStudiedToday) return
    previousShownHasStudiedTodayRef.current = shownHasStudiedToday
    streakHudHold.notifyShownValueChange()
  }, [shownHasStudiedToday])

  const indicator = <StreakIndicator isRescueBelow current={shownCurrent} hasStudiedToday={shownHasStudiedToday} rescues={shownRescues} />
  if (!isPressable) return <span ref={slabRef} className={`${HUD_SLAB_CHIP_CLASS} py-0.5`}>{indicator}</span>

  /**
   * 押したキーが Esc で説明が開いていれば、閉じて印にフォーカスを戻す
   */
  const closeOnEscape = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape" || !isOpen) return
    event.preventDefault()
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  return (
    <div ref={wrapperRef} className={WRAPPER_CLASS[layout]} onKeyDown={closeOnEscape}>
      <button
        ref={buttonRef}
        aria-controls={isOpen ? explanationId : undefined}
        aria-expanded={isOpen}
        className={`${HUD_PRESSABLE_CHIP_CLASS} py-0.5 ${CHIP_WIDTH_CLASS[layout]} ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`}
        type="button"
        onClick={() => setIsOpen(isOpenNow => !isOpenNow)}
      >
        {indicator}
      </button>
      {isOpen && (
        <div className={`absolute z-40 rounded-control border border-line-strong bg-overlay p-3 shadow-float ${EXPLANATION_PLACEMENT_CLASS[layout]}`} id={explanationId}>
          <p className="text-sm font-bold text-fg">{describeRescuesLeft(shownRescues.available)}</p>
          <RescueExplanation className="mt-1" earnIntervalDays={shownRescues.earnIntervalDays} max={shownRescues.max} />
        </div>
      )}
    </div>
  )
}
