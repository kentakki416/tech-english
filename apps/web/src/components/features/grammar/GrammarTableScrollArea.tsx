"use client"

import { type ReactNode, useEffect, useRef, useState } from "react"

import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { resolveTableScrollState } from "@/features/grammar/grammar-table"

/**
 * 教材の表を枠で包み、表が枠より広いとき（375px など）は枠の中だけを横に動かす。右に隠れた列がある間だけ右端を紙の地に溶かして続きを示し、
 * 動かせる間は Tab で枠に移って矢印キーでも動かせるようにする
 */
export function GrammarTableScrollArea({ children }: { children: ReactNode }) {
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
      const scrollState = resolveTableScrollState(scrollArea)
      setCanScroll(scrollState.canScroll)
      setHasMoreOnRight(scrollState.hasMoreOnRight)
    }
    /**
     * observe した直後にも 1 回呼ばれる。画面の幅と、書体の読み込みで表の幅が変わったときにも測り直す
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
    <div className="relative mt-5">
      <div
        ref={scrollAreaRef}
        aria-label={canScroll ? "横に動かせる表" : undefined}
        className={`overflow-x-auto rounded-control border border-paper-edge ${FOCUS_RING_CLASS}`}
        role={canScroll ? "region" : undefined}
        tabIndex={canScroll ? 0 : undefined}
      >
        {children}
      </div>
      {/**
        * 張り付く主要ボタンの区画の上端と同じく、影ではなく淡い地で溶かす。幅 24px は表の 1 文字（15px）が丸ごと淡くなる幅
        */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-y-px right-px w-6 rounded-r-control bg-linear-to-r from-paper/0 to-paper/95 motion-safe:transition-opacity motion-safe:duration-[160ms] motion-safe:ease-out ${hasMoreOnRight ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  )
}
