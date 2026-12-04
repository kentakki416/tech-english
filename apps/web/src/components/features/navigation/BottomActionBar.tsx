"use client"

import { type ReactNode, useEffect, useRef } from "react"

import { calculateFocusScroll, isStuckToBottom, resolveCoverTop } from "@/components/features/navigation/sticky-bar-geometry"
import { defineClassNames } from "@/libs/class-names"

/**
 * 止まる位置には、下のタブの上の線の 1px も足す。
 * 区画の中では `--bottom-action-bar-h` を 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない。
 * 上の線は、区画が本来の位置にあるとき（`data-resting`）だけ出す。張り付いている間に出すと、後ろの本文を文字の途中から横切り、壊れたように見えるため。
 * JS が動く前（hydration の前）は張り付いた見た目にしておく。開いた直後はたいてい張り付いているので、線が出てから消える動きを開くたびに見せない
 */
const BAR_CLASS = defineClassNames("group max-sm:sticky max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:z-10 max-sm:rounded-b-xl max-sm:border-t max-sm:border-transparent max-sm:bg-surface/95 max-sm:py-3 max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px] max-sm:data-resting:border-line max-sm:motion-safe:transition-[border-color] max-sm:motion-safe:duration-[160ms] max-sm:motion-safe:ease-out")

/**
 * 区画が本来の位置にないとき（張り付いている間と hydration の前）だけ、区画の上に後ろの本文を溶かす淡い地を重ねる。24px は本文の 1 行（22.75px）が丸ごと淡くなる高さ。
 * 区画の地と同じ `surface` から作り、地の色を変えたときに取り残されないようにする
 */
const FADE_CLASS = defineClassNames("pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-b from-surface/0 to-surface/95 opacity-100 group-data-resting:opacity-0 motion-safe:transition-opacity motion-safe:duration-[160ms] motion-safe:ease-out sm:hidden")

/**
 * 下のタブなど固定の層の中の要素は、ページを送っても動かない
 */
const isInsideFixedLayer = (element: Element): boolean => {
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (getComputedStyle(node).position === "fixed") return true
  }
  return false
}

/**
 * 640px 未満で、主要ボタンの区画を下のタブの上に張り付かせる。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと下のタブの上まで上がらない
 */
export function BottomActionBar({ children, className = "" }: { children: ReactNode, className?: string }) {
  const barRef = useRef<HTMLDivElement>(null)

  /**
   * 張り付いているかを、区画と、親の要素の下端から出した区画の本来の位置とで比べ、張り付いていなければ `data-resting` を付ける。
   * CSS だけでは sticky の要素が今張り付いているかを見分けられない。スクロールのたびに描き直さないよう、React の状態にしない
   */
  useEffect(() => {
    const bar = barRef.current
    const parent = bar?.parentElement
    if (!bar || !parent) return
    let frame = 0
    const updateRestingAttribute = () => {
      frame = 0
      const parentStyle = getComputedStyle(parent)
      const naturalBottom = parent.getBoundingClientRect().bottom
        - Number.parseFloat(parentStyle.borderBottomWidth)
        - Number.parseFloat(parentStyle.paddingBottom)
      const isStuck = isStuckToBottom({
        barBottom: bar.getBoundingClientRect().bottom,
        isSticky: getComputedStyle(bar).position === "sticky",
        naturalBottom,
      })
      bar.toggleAttribute("data-resting", !isStuck)
    }
    /**
     * 次の描画の前に 1 回だけ測る（同じフレームの中で何度呼んでも 1 回）
     */
    const scheduleRestingUpdate = () => {
      if (frame === 0) frame = requestAnimationFrame(updateRestingAttribute)
    }
    /**
     * 区画の高さを `--bottom-action-bar-h` で親の要素に渡す。中身（エラーの文など）が折り返すと区画の高さが変わるので、固定の値にせず測り直す。
     * 区画や親の要素の高さが変わると（週の目標の欄が折り返すなど）本来の位置も変わるので、張り付いているかも測り直す
     */
    const updateBarHeight = () => {
      parent.style.setProperty("--bottom-action-bar-h", `${bar.offsetHeight}px`)
      scheduleRestingUpdate()
    }
    updateRestingAttribute()
    window.addEventListener("scroll", scheduleRestingUpdate, { passive: true })
    window.addEventListener("resize", scheduleRestingUpdate)
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測らず、変数は既定の 0 のままにする
     */
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateBarHeight)
    observer?.observe(bar)
    observer?.observe(parent)
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame)
      window.removeEventListener("scroll", scheduleRestingUpdate)
      window.removeEventListener("resize", scheduleRestingUpdate)
      observer?.disconnect()
      parent.style.removeProperty("--bottom-action-bar-h")
    }
  }, [])

  /**
   * フォーカスした要素が区画や下のタブの裏にあれば、区画の上まで送る。
   * 要素が画面の中にあると、ブラウザは Tab で移ってもスクロールしないので、scroll-margin が効かない
   */
  useEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const handleFocusIn = (event: FocusEvent) => {
      const target = event.target
      if (!(target instanceof Element) || bar.contains(target) || isInsideFixedLayer(target)) return
      const barStyle = getComputedStyle(bar)
      if (barStyle.position !== "sticky") return
      const barRect = bar.getBoundingClientRect()
      /**
       * `data-resting` は読まない。ブラウザが要素を画面に入れたスクロールの後、まだ測り直していないことがあるため
       */
      const coverTop = resolveCoverTop({
        barBottom: barRect.bottom,
        barHeight: barRect.height,
        barTop: barRect.top,
        tabTop: window.innerHeight - Number.parseFloat(barStyle.bottom),
      })
      const top = calculateFocusScroll({ coverTop, targetBottom: target.getBoundingClientRect().bottom })
      if (top === 0) return
      window.scrollBy({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", top })
    }
    document.addEventListener("focusin", handleFocusIn)
    return () => document.removeEventListener("focusin", handleFocusIn)
  }, [])

  return (
    <div ref={barRef} className={`${BAR_CLASS} ${className}`}>
      <span aria-hidden className={FADE_CLASS} />
      {children}
    </div>
  )
}
