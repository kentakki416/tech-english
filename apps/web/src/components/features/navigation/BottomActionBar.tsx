"use client"

import { type ReactNode, useEffect, useRef } from "react"

import { defineClassNames } from "@/libs/class-names"

/**
 * 止まる位置には、下のタブの上の線の 1px も足す。
 * 区画の中では `--bottom-action-bar-h` を 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない
 */
const BAR_CLASS = defineClassNames("max-sm:sticky max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:rounded-b-xl max-sm:border-t max-sm:border-line max-sm:bg-surface/95 max-sm:py-3 max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px]")

/**
 * 640px 未満で、主要ボタンの区画を下のタブの上に張り付かせる。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと下のタブの上まで上がらない
 */
export function BottomActionBar({ children, className = "" }: { children: ReactNode, className?: string }) {
  const barRef = useRef<HTMLDivElement>(null)

  /**
   * 区画の高さを `--bottom-action-bar-h` で親の要素に渡す。中身（エラーの文など）が折り返すと区画の高さが変わるので、固定の値にせず測り直す
   */
  useEffect(() => {
    const bar = barRef.current
    const parent = bar?.parentElement
    if (!bar || !parent) return
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測らず、変数は既定の 0 のままにする
     */
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(() => parent.style.setProperty("--bottom-action-bar-h", `${bar.offsetHeight}px`))
    observer.observe(bar)
    return () => {
      observer.disconnect()
      parent.style.removeProperty("--bottom-action-bar-h")
    }
  }, [])

  return (
    <div ref={barRef} className={`${BAR_CLASS} ${className}`}>
      {children}
    </div>
  )
}
