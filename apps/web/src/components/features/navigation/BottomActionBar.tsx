"use client"

import { type ReactNode, useEffect, useRef } from "react"

import { calculateFocusScroll, isStuckToBottom, resolveCoverTop } from "@/components/features/navigation/sticky-bar-geometry"
import { defineClassNames } from "@/libs/class-names"

type StickyBreakpoint = "lg" | "sm"

/**
 * 区画の中では `--bottom-action-bar-h` を 0 に戻し、中のボタンに Tab で移ったときに余計にスクロールさせない。
 * 最初の判定の前（hydration の前・描いた直後）は張り付いた見た目にしておく。張り付いているのに本来の位置の見た目で描くと、
 * 後ろの本文の上に、地の無い区画（page-bottom）や文字を横切る線（card-above-tab）が出るため。
 * 動きは最初の判定の後（`data-ready`）から付ける。最初から付けると、本来の位置にある区画が、開くたびに張り付いた見た目から 160ms かけて変わるため
 */
const BAR_CLASS: Record<StickyBreakpoint, string> = defineClassNames({
  lg: "group max-lg:sticky max-lg:z-10 max-lg:border-t max-lg:border-transparent max-lg:backdrop-blur max-lg:[--bottom-action-bar-h:0px] max-lg:data-ready:motion-safe:transition-[border-color,background-color] max-lg:data-ready:motion-safe:duration-[160ms] max-lg:data-ready:motion-safe:ease-out",
  sm: "group max-sm:sticky max-sm:z-10 max-sm:border-t max-sm:border-transparent max-sm:backdrop-blur max-sm:[--bottom-action-bar-h:0px] max-sm:data-ready:motion-safe:transition-[border-color,background-color] max-sm:data-ready:motion-safe:duration-[160ms] max-sm:data-ready:motion-safe:ease-out",
})

type BottomActionBarPlacement = "card-above-tab" | "page-bottom"

/**
 * card-above-tab はカード（`surface`）の中に置き、下のタブの上に止める（下のタブの上の線の 1px も足す）。
 * 上の線は、区画が本来の位置にあるとき（`data-resting`）だけ出す。張り付いている間に出すと、後ろの本文を文字の途中から横切り、壊れたように見えるため。
 * page-bottom は、下のタブの無いナビの外の画面で、ページの地（`canvas`）に置き、画面の下端に止める。区画の下に何も無いので、
 * 下の安全域（iPhone のホームバー）の分を区画の余白にして地で覆う。カードの縁が無いので、角を丸めず上の線も出さない。
 * 本来の位置にあるときは地を透かす。`canvas` の地はページの後ろの光（`.app-backdrop`）より暗く、区画だけが暗い帯に見えるため
 */
const PLACEMENT_CLASS: Record<BottomActionBarPlacement, string> = defineClassNames({
  "card-above-tab": "max-sm:bottom-[calc(var(--nav-bar-h)+1px+env(safe-area-inset-bottom))] max-sm:rounded-b-xl max-sm:bg-surface/95 max-sm:py-3 max-sm:data-resting:border-line",
  "page-bottom": "max-sm:bottom-0 max-sm:bg-canvas/95 max-sm:pt-3 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:data-resting:bg-transparent max-sm:data-resting:backdrop-blur-none",
})

/**
 * page-bottom を 1024px 未満で張り付かせるときの、PLACEMENT_CLASS の page-bottom と同じ見た目
 */
const PAGE_BOTTOM_BELOW_LG_CLASS = defineClassNames("max-lg:bottom-0 max-lg:bg-canvas/95 max-lg:pt-3 max-lg:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-lg:data-resting:bg-transparent max-lg:data-resting:backdrop-blur-none")

/**
 * 親の要素が画面の真ん中にある前提で、親の要素の左右の隙間の分だけ外に広げ、同じ分の余白で中身を親の要素の幅にそろえる。
 * 画面の幅は `100vw` でなく、測った `--bottom-action-bar-viewport-w`（縦のスクロールバーを除いた幅）にする。`100vw` はスクロールバーの幅を含み、
 * スクロールバーのある窓では区画がその半分だけ右にはみ出して、頁が横にずれるため。`100vw` は測る前（hydration の前）の値
 */
const FULL_BLEED_CLASS: Record<StickyBreakpoint, string> = defineClassNames({
  lg: "max-lg:mx-[calc(50%-var(--bottom-action-bar-viewport-w,100vw)/2)] max-lg:px-[calc(var(--bottom-action-bar-viewport-w,100vw)/2-50%)]",
  sm: "max-sm:mx-[calc(50%-var(--bottom-action-bar-viewport-w,100vw)/2)] max-sm:px-[calc(var(--bottom-action-bar-viewport-w,100vw)/2-50%)]",
})

/**
 * 区画が本来の位置にないとき（張り付いている間と hydration の前）だけ、区画の上に後ろの本文を溶かす淡い地を重ねる。24px は本文の 1 行（22.75px）が丸ごと淡くなる高さ
 */
const FADE_CLASS = defineClassNames("pointer-events-none absolute inset-x-0 bottom-full h-6 bg-linear-to-b opacity-100 group-data-resting:opacity-0 group-data-ready:motion-safe:transition-opacity group-data-ready:motion-safe:duration-[160ms] group-data-ready:motion-safe:ease-out")

/**
 * 張り付かない幅では淡い地を出さない
 */
const FADE_HIDDEN_CLASS: Record<StickyBreakpoint, string> = defineClassNames({
  lg: "lg:hidden",
  sm: "sm:hidden",
})

/**
 * 区画の地と同じ色から作り、地の色を変えたときに取り残されないようにする
 */
const FADE_PLACEMENT_CLASS: Record<BottomActionBarPlacement, string> = defineClassNames({
  "card-above-tab": "from-surface/0 to-surface/95",
  "page-bottom": "from-canvas/0 to-canvas/95",
})

/**
 * 要素か、その祖先のどれかが position: fixed なら true を返す
 */
const isInsideFixedLayer = (element: Element): boolean => {
  for (let node: Element | null = element; node !== null; node = node.parentElement) {
    if (getComputedStyle(node).position === "fixed") return true
  }
  return false
}

/**
 * 主要ボタン（children）の区画を出し、640px 未満（`stickyBelow="lg"` では 1024px 未満）で下のタブの上（`page-bottom` では画面の下端）に張り付かせる。
 * 張り付いている間は区画の上に淡い地を重ね、Tab で移った要素が区画や下のタブの裏に隠れたら区画の上まで送る。
 * sticky の区画は親の要素の外に出ないので、親の要素が低いと止まる位置まで上がらない
 */
export function BottomActionBar({
  children,
  className = "",
  isFullBleed = false,
  placement = "card-above-tab",
  stickyBelow = "sm",
}: {
  children: ReactNode
  className?: string
} & (
  /**
   * card-above-tab が止まる下のタブは 640px 未満にしか無い。カードの中に置くので、画面の端まで広げない
   */
  | { isFullBleed?: false, placement?: "card-above-tab", stickyBelow?: "sm" }
  | {
    /**
     * 張り付く幅で、区画を画面の左右の端まで広げる（中身は親の要素の幅のまま）
     */
    isFullBleed?: boolean
    placement: "page-bottom"
    stickyBelow?: StickyBreakpoint
  }
)) {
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
    /**
     * 区画の今の下端と、親の要素の内側の下端（区画の本来の位置）を比べ、張り付いていなければ `data-resting` を付け、張り付いていれば外す
     */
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
     * 縦のスクロールバーを除いた画面の幅を、区画に `--bottom-action-bar-viewport-w` で書く
     */
    const updateViewportWidth = () => {
      bar.style.setProperty("--bottom-action-bar-viewport-w", `${document.documentElement.clientWidth}px`)
    }
    /**
     * 区画の高さを `--bottom-action-bar-h` で親の要素に渡す。中身（エラーの文など）が折り返すと区画の高さが変わるので、固定の値にせず測り直す。
     * 区画や親の要素の高さが変わると本来の位置も変わるので、張り付いているかも測り直す。画面の幅も測り直す
     */
    const remeasureAfterResize = () => {
      parent.style.setProperty("--bottom-action-bar-h", `${bar.offsetHeight}px`)
      updateViewportWidth()
      scheduleRestingUpdate()
    }
    updateViewportWidth()
    updateRestingAttribute()
    /**
     * 最初の判定の見た目を、動きを付ける前に確定させる（レイアウトを読むと確定する）。確定させずに `data-ready` を付けると、
     * 同じスタイルの計算の中で動きが付き、張り付いた見た目から本来の位置の見た目へ動いてしまう
     */
    bar.getBoundingClientRect()
    bar.toggleAttribute("data-ready", true)
    window.addEventListener("scroll", scheduleRestingUpdate, { passive: true })
    window.addEventListener("resize", scheduleRestingUpdate)
    /**
     * ResizeObserver の無い環境（テストの jsdom など）では測り直さず、`--bottom-action-bar-h` は既定の 0 のままにする
     */
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(remeasureAfterResize)
    observer?.observe(bar)
    observer?.observe(parent)
    /**
     * 画面の幅は、親の要素の幅が変わらなくても変わる（親の要素が max-width で止まっている幅で、窓を狭めたときや縦のスクロールバーが出たとき）。
     * ルートの要素の幅はスクロールバーを除いた画面の幅なので、ルートの要素も見る
     */
    observer?.observe(document.documentElement)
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
    /**
     * フォーカスした要素が区画や下のタブの裏に隠れていれば、区画の上に出るまでページを送る。区画の中・固定の層の中の要素と、区画が張り付かない幅では送らない
     */
    const scrollFocusedElementAboveBar = (event: FocusEvent) => {
      const target = event.target
      /**
       * 下のタブなど固定の層の中の要素は、ページを送っても動かないので送らない
       */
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
      const scrollDistance = calculateFocusScroll({ coverTop, targetBottom: target.getBoundingClientRect().bottom })
      if (scrollDistance === 0) return
      window.scrollBy({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", top: scrollDistance })
    }
    document.addEventListener("focusin", scrollFocusedElementAboveBar)
    return () => document.removeEventListener("focusin", scrollFocusedElementAboveBar)
  }, [])

  return (
    <div ref={barRef} className={`${BAR_CLASS[stickyBelow]} ${stickyBelow === "lg" ? PAGE_BOTTOM_BELOW_LG_CLASS : PLACEMENT_CLASS[placement]} ${isFullBleed ? FULL_BLEED_CLASS[stickyBelow] : ""} ${className}`}>
      <span aria-hidden className={`${FADE_CLASS} ${FADE_HIDDEN_CLASS[stickyBelow]} ${FADE_PLACEMENT_CLASS[placement]}`} />
      {children}
    </div>
  )
}
