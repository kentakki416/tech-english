"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

import { defineClassNames } from "@/libs/class-names"

import { FOCUS_RING_CLASS } from "./focus-ring-class-name"
import { resolveHorizontalScrollState } from "./horizontal-scroll-state"

/**
 * 区画を置く地の色（枠に地の色を付けたときは、その色）。paper：生成りの紙、canvas：ページの地、surface：カード・パネルの地
 */
export type HorizontalScrollGround = "canvas" | "paper" | "surface"

/**
 * 張り付く主要ボタンの区画の上端と同じく、影ではなく、置いた地と同じ色の淡い地で溶かす
 */
const FADE_GROUND_CLASS: Record<HorizontalScrollGround, string> = defineClassNames({
  canvas: "from-canvas/0 to-canvas/95",
  paper: "from-paper/0 to-paper/95",
  surface: "from-surface/0 to-surface/95",
})

/**
 * 中身（表・コード）を枠で包み、中身が枠より広いとき（375px など）は枠の中だけを横に動かす。右に隠れた中身がある間だけ右端を ground の地に溶かして
 * 続きを示し、動かせる間は label を名前にした区画にして、Tab で移って矢印キーでも動かせるようにする
 */
export function HorizontalScrollArea({ children, className = "", frameClassName = "", ground, label }: {
  children: ReactNode
  /**
   * 包み全体の置き方（上下の間など）
   */
  className?: string
  /**
   * 横に動く枠の見た目（枠線・角丸・地など）
   */
  frameClassName?: string
  ground: HorizontalScrollGround
  label: string
}) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [canScroll, setCanScroll] = useState(false)
  const [hasMoreOnRight, setHasMoreOnRight] = useState(false)

  useEffect(() => {
    const scrollArea = scrollAreaRef.current
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測らず、手がかりを出さない
     */
    if (scrollArea === null || typeof ResizeObserver === "undefined") return
    const updateScrollState = () => {
      const scrollState = resolveHorizontalScrollState(scrollArea)
      setCanScroll(scrollState.canScroll)
      setHasMoreOnRight(scrollState.hasMoreOnRight)
    }
    /**
     * observe した直後にも 1 回呼ばれる。画面の幅と、書体の読み込みで中身の幅が変わったときにも測り直す
     */
    const resizeObserver = new ResizeObserver(updateScrollState)
    resizeObserver.observe(scrollArea)
    if (scrollArea.firstElementChild !== null) resizeObserver.observe(scrollArea.firstElementChild)
    scrollArea.addEventListener("scroll", updateScrollState, { passive: true })
    return () => {
      resizeObserver.disconnect()
      scrollArea.removeEventListener("scroll", updateScrollState)
    }
  }, [])

  return (
    <div className={`relative ${className}`}>
      <div
        ref={scrollAreaRef}
        aria-label={canScroll ? label : undefined}
        className={`overflow-x-auto ${FOCUS_RING_CLASS} ${frameClassName}`}
        role={canScroll ? "region" : undefined}
        tabIndex={canScroll ? 0 : undefined}
      >
        {children}
      </div>
      {/**
        * 幅 24px は本文の 1 文字（15px）が丸ごと淡くなる幅
        */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-px right-px w-6 rounded-r-control bg-linear-to-r motion-safe:transition-opacity motion-safe:duration-[160ms] motion-safe:ease-out ${FADE_GROUND_CLASS[ground]} ${hasMoreOnRight ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  )
}
