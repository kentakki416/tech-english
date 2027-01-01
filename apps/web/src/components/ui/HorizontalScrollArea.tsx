"use client"

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react"

import { defineClassNames } from "@/libs/class-names"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

import { CHILD_FOCUS_RING_CLASS, FOCUS_RING_CLASS } from "./focus-ring-class-name"
import { NO_HORIZONTAL_BLANK_EDGES, resolveHorizontalBlankEdges } from "./horizontal-scroll-blank-edges"
import { resolveFocusRevealScrollDelta } from "./horizontal-scroll-reveal"
import { resolveHorizontalScrollState } from "./horizontal-scroll-state"

/**
 * 区画を置く地の色（枠に地の色を付けたときは、その色）。paper：生成りの紙、canvas：ページの地、surface：カード・パネルの地、
 * backdrop：枠に地の色を付けずにページの背景（1 色でない）にじかに置く
 */
export type HorizontalScrollGround = "backdrop" | "canvas" | "paper" | "surface"

/**
 * 隠れた中身のある端は、影ではなく、置いた地と同じ色の淡い地で溶かす
 */
const FADE_GROUND_CLASS: Record<Exclude<HorizontalScrollGround, "backdrop">, string> = defineClassNames({
  canvas: "from-canvas/0 to-canvas/95",
  paper: "from-paper/0 to-paper/95",
  surface: "from-surface/0 to-surface/95",
})

const FADE_TRANSITION_CLASS = defineClassNames("motion-safe:transition-opacity motion-safe:duration-[160ms] motion-safe:ease-out")

/**
 * 隠れた中身のある端を溶かす地・透かしの幅。本文の 1 文字（15px）が丸ごと淡くなる幅。クラスには CSS 変数 --edge-fade-width で渡す
 */
const EDGE_FADE_WIDTH_PX = 24

/**
 * ground が backdrop のときの枠。1 色でない地に地の色を重ねると周りより暗い塊に見えるので、重ねずに、隠れた中身のある端の中身を
 * 重ねる地と同じ幅で透かす。mask は枠の外に描く輪も切るので、枠には輪を出さず、包みに CHILD_FOCUS_RING_CLASS で出す
 */
const BACKDROP_FRAME_CLASS = defineClassNames({
  base: "focus-visible:outline-none",
  left: "mask-l-from-[calc(100%-var(--edge-fade-width))]",
  right: "mask-r-from-[calc(100%-var(--edge-fade-width))]",
})

/**
 * 中身の中の字の箱を、画面の位置で集める。字を包むインラインの要素（コード・太字など）があれば、そのうちいちばん外の要素の箱にし、地の色と余白も含める
 */
const listTextBoxRects = (content: Element): DOMRect[] => {
  const textBoxRects: DOMRect[] = []
  const textWalker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)
  for (let textNode = textWalker.nextNode(); textNode !== null; textNode = textWalker.nextNode()) {
    if (textNode.textContent?.trim() === "") continue
    // コードの中の語をさらに包む要素の箱では、コードの地の余白が入らないので、いちばん外のインラインの要素まで上る
    let outermostInlineElement: Element | null = null
    for (let element = textNode.parentElement; element !== null && element !== content && getComputedStyle(element).display === "inline"; element = element.parentElement) {
      outermostInlineElement = element
    }
    if (outermostInlineElement !== null) {
      textBoxRects.push(...outermostInlineElement.getClientRects())
      continue
    }
    const textRange = document.createRange()
    textRange.selectNodeContents(textNode)
    textBoxRects.push(...textRange.getClientRects())
  }
  return textBoxRects
}

/**
 * 中身（表・コード）を枠で包み、中身が枠より広いとき（375px など）は枠の中だけを横に動かす。左・右に隠れた中身がある間だけ、その側の端を ground の地に
 * 溶かして（backdrop なら中身を透かして）続きを示し、動かせる間は label を名前にした区画にして、Tab で移って矢印キーでも動かせるようにする。
 * ignoreBlankEdges なら、中身の端の字の無い空きは隠れた中身に数えず、左端に置いたまま字が全部見えるときは、はみ出した空きを枠で切って動かさない。
 * 動かせる間は、中の要素に Tab で移ったとき（移った後に要素の幅が変わったときも）、その要素と輪が端の地・透かしに掛からないところまで枠を動かす。
 * startAtEnd なら、最初は右端まで動かしておく
 */
export function HorizontalScrollArea({ children, className = "", frameClassName = "", ground, ignoreBlankEdges = false, label, startAtEnd = false }: {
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
  /**
   * 中身の端に字の無い空き（表のセルの余白など）があり、字のほかに端で切れて困る物（絵・枠線のある札など）が無いとき true
   */
  ignoreBlankEdges?: boolean
  label: string
  /**
   * 新しいものを右に並べた中身（日付の列など）で、最初に右端の最新を見せるとき true
   */
  startAtEnd?: boolean
}) {
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [canScroll, setCanScroll] = useState(false)
  const [isBlankOverflowClipped, setIsBlankOverflowClipped] = useState(false)
  const [hasMoreOnLeft, setHasMoreOnLeft] = useState(false)
  const [hasMoreOnRight, setHasMoreOnRight] = useState(false)

  useEffect(() => {
    const scrollArea = scrollAreaRef.current
    // ResizeObserver の無い環境（テストの jsdom など）では測らず、手がかりを出さない
    if (scrollArea === null || typeof ResizeObserver === "undefined") return
    if (startAtEnd) scrollArea.scrollLeft = scrollArea.scrollWidth
    const content = scrollArea.firstElementChild
    let blankEdges = NO_HORIZONTAL_BLANK_EDGES
    const updateScrollState = () => {
      const scrollState = resolveHorizontalScrollState(scrollArea, blankEdges)
      setCanScroll(scrollState.canScroll)
      setHasMoreOnLeft(scrollState.hasMoreOnLeft)
      setHasMoreOnRight(scrollState.hasMoreOnRight)
    }
    /**
     * ignoreBlankEdges なら中身の端の字の無い空きを測り直し、左端に置いたまま字が全部見えるなら、枠を左端に戻して動かせないようにする。
     * そのあと今の位置での状態を決める
     */
    const measureBlankEdgesAndUpdate = () => {
      if (ignoreBlankEdges && content !== null) {
        blankEdges = resolveHorizontalBlankEdges({ contentRect: content.getBoundingClientRect(), textBoxRects: listTextBoxRects(content) })
        // はみ出しが右の空きの中だけでも、動かせると、動かした分だけ左の空きが隠れ、左の空きより動かせば左の字が隠れる
        const isTextVisibleFromLeft = !resolveHorizontalScrollState(scrollArea, blankEdges).canScroll
        setIsBlankOverflowClipped(isTextVisibleFromLeft)
        if (isTextVisibleFromLeft) scrollArea.scrollLeft = 0
      }
      updateScrollState()
    }
    // observe した直後にも 1 回呼ばれる。画面の幅と、書体の読み込みで中身の幅が変わったときにも測り直す
    const resizeObserver = new ResizeObserver(measureBlankEdgesAndUpdate)
    resizeObserver.observe(scrollArea)
    if (content !== null) resizeObserver.observe(content)
    scrollArea.addEventListener("scroll", updateScrollState, { passive: true })
    // 書体の読み込みで字の位置だけが変わり、枠と中身の幅が変わらないときは ResizeObserver が知らせないので、読み込みが終わるたびにも測り直す。
    // jsdom は document.fonts を持たない
    if (ignoreBlankEdges) document.fonts?.addEventListener("loadingdone", measureBlankEdgesAndUpdate)
    return () => {
      resizeObserver.disconnect()
      scrollArea.removeEventListener("scroll", updateScrollState)
      document.fonts?.removeEventListener("loadingdone", measureBlankEdgesAndUpdate)
    }
  }, [ignoreBlankEdges, startAtEnd])

  useEffect(() => {
    const scrollArea = scrollAreaRef.current
    if (scrollArea === null || !canScroll) return
    let revealFrameId = 0
    /**
     * 枠の中の要素にキーボードで移ったフォーカスがあれば、次の描画の前に、その要素と輪が端の地・透かしの外に全部入るまで枠を動かす。
     * 区画そのもののフォーカスと、枠の外のフォーカスでは動かさない
     */
    const revealFocusedChild = () => {
      const focusedElement = document.activeElement
      if (!(focusedElement instanceof HTMLElement) || focusedElement === scrollArea || !scrollArea.contains(focusedElement)) return
      // マウス・指で押したフォーカスで動かすと、押している間に指の下の要素が替わり、click が押した要素に届かないので、キーボードで移ったときだけ動かす
      if (!focusedElement.matches(":focus-visible")) return
      cancelAnimationFrame(revealFrameId)
      // Chrome はフォーカスの後に、全部隠れた要素だけを枠の中ほどへ動かし、一部でも見えている要素（透かしの下の要素も）は動かさない。動かした後の位置で測るため、次の描画の前まで待つ
      revealFrameId = requestAnimationFrame(() => {
        if (document.activeElement !== focusedElement) return
        const scrollDelta = resolveFocusRevealScrollDelta({
          // 透かしは枠の端から、地は枠線の分 1px 内側（left-px・right-px）から覆うので、どちらにも掛からないよう 1px 足す
          edgeInset: EDGE_FADE_WIDTH_PX + 1,
          frameRect: scrollArea.getBoundingClientRect(),
          targetRect: focusedElement.getBoundingClientRect(),
          targetStyle: getComputedStyle(focusedElement),
        })
        if (scrollDelta !== 0) scrollArea.scrollBy({ behavior: readPrefersReducedMotion() ? "instant" : "smooth", left: scrollDelta })
      })
    }
    // フォーカスのある要素は、押されて広がる（選んだ印が付く・書体が読み込まれるなど）と端の地・透かしに掛かることがある。大きさの決まった包みの中の要素が
    // 広がっても中身の大きさは変わらないので、中身とフォーカスのある要素の両方の大きさを見張って測り直す
    const contentResizeObserver = new ResizeObserver(revealFocusedChild)
    if (scrollArea.firstElementChild !== null) contentResizeObserver.observe(scrollArea.firstElementChild)
    // 見張りを始めた直後にも 1 回知らせが来るので、フォーカスが移ったときの測りもこの知らせで行う
    const focusedChildResizeObserver = new ResizeObserver(revealFocusedChild)
    /**
     * 枠の中でフォーカスを受けた要素だけを見張り、前にフォーカスのあった要素の見張りはやめる
     */
    const observeFocusedChild = (event: FocusEvent) => {
      focusedChildResizeObserver.disconnect()
      if (event.target instanceof Element && event.target !== scrollArea) focusedChildResizeObserver.observe(event.target)
    }
    scrollArea.addEventListener("focusin", observeFocusedChild)
    return () => {
      scrollArea.removeEventListener("focusin", observeFocusedChild)
      contentResizeObserver.disconnect()
      focusedChildResizeObserver.disconnect()
      cancelAnimationFrame(revealFrameId)
    }
  }, [canScroll])

  const frameEdgeClassName = ground === "backdrop"
    ? `${BACKDROP_FRAME_CLASS.base} ${hasMoreOnLeft ? BACKDROP_FRAME_CLASS.left : ""} ${hasMoreOnRight ? BACKDROP_FRAME_CLASS.right : ""}`
    : FOCUS_RING_CLASS

  return (
    <div
      className={`relative ${ground === "backdrop" ? CHILD_FOCUS_RING_CLASS : ""} ${className}`}
      style={{ "--edge-fade-width": `${EDGE_FADE_WIDTH_PX}px` } as CSSProperties}
    >
      <div
        ref={scrollAreaRef}
        aria-label={canScroll ? label : undefined}
        className={`${isBlankOverflowClipped ? "overflow-x-hidden" : "overflow-x-auto"} ${frameEdgeClassName} ${frameClassName}`}
        role={canScroll ? "region" : undefined}
        tabIndex={canScroll ? 0 : undefined}
      >
        {children}
      </div>
      {ground !== "backdrop" && (
        <>
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-y-px left-px w-(--edge-fade-width) rounded-l-control bg-linear-to-l ${FADE_TRANSITION_CLASS} ${FADE_GROUND_CLASS[ground]} ${hasMoreOnLeft ? "opacity-100" : "opacity-0"}`}
          />
          <div
            aria-hidden
            className={`pointer-events-none absolute inset-y-px right-px w-(--edge-fade-width) rounded-r-control bg-linear-to-r ${FADE_TRANSITION_CLASS} ${FADE_GROUND_CLASS[ground]} ${hasMoreOnRight ? "opacity-100" : "opacity-0"}`}
          />
        </>
      )}
    </div>
  )
}
