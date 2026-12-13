"use client"

import { usePathname } from "next/navigation"
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react"

import { RescueExplanation } from "@/components/features/streak/RescueExplanation"
import type { StreakRescueCount } from "@/components/features/streak/RescuePips"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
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
 * ナビの連続学習日数の印。救済の上限が 1 以上なら印をボタンにし、押すと救済の残りとしくみの説明を開閉する。
 * Esc で閉じたときは印にフォーカスを戻す。外を押したときとページが移ったときも閉じる
 */
export function StreakIndicatorButton({ current, hasStudiedToday, layout, rescues }: StreakIndicatorButtonProps) {
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [previousPathname, setPreviousPathname] = useState(pathname)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const explanationId = useId()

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

  const indicator = <StreakIndicator current={current} hasStudiedToday={hasStudiedToday} isRescueBelow={layout === "side"} rescues={rescues} />
  if (rescues.max === 0) return indicator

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
      {/**
        * ナビの並びと、読み込む間の空の場所（NavStatusPlaceholder）の大きさを変えないよう、ボタンの余白の分だけ外側の余白を詰める
        */}
      <button
        ref={buttonRef}
        aria-controls={isOpen ? explanationId : undefined}
        aria-expanded={isOpen}
        className={`-m-1.5 flex cursor-pointer rounded-control p-1.5 transition-[background-color] duration-[160ms] hover:bg-raised ${TAP_TARGET_CLASS} ${FOCUS_RING_CLASS}`}
        type="button"
        onClick={() => setIsOpen(isOpenNow => !isOpenNow)}
      >
        {indicator}
      </button>
      {isOpen && (
        <div className={`absolute z-40 rounded-control border border-line-strong bg-overlay p-3 shadow-float ${EXPLANATION_PLACEMENT_CLASS[layout]}`} id={explanationId}>
          <p className="text-sm font-bold text-fg">{describeRescuesLeft(rescues.available)}</p>
          <RescueExplanation className="mt-1" earnIntervalDays={rescues.earnIntervalDays} max={rescues.max} />
        </div>
      )}
    </div>
  )
}
