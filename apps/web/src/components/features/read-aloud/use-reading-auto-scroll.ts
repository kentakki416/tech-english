"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

/**
 * 本文をスクロールするキー。読み上げ中に押されたら自動スクロールを止める
 */
const SCROLL_KEYS = ["ArrowDown", "ArrowUp", "End", "Home", "PageDown", "PageUp", " "]

/**
 * キーを押した先が、文字を入力する要素（input・select・textarea・contenteditable）かを返す
 */
const isEditableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "SELECT", "TEXTAREA"].includes(target.tagName))

/**
 * キーを押した先が、ボタン・リンク・メニューの項目のような押せる要素か、その中の要素かを返す
 */
const isActivatableTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && target.closest("a, button, [role='button'], [role='menuitemradio']") !== null

/**
 * blockIndex の段落（id が `block-{blockIndex}` の要素）の始まりが画面の上の方に来るまで、本文をスクロールする。
 * 視差効果を減らす設定のときはアニメーションさせない
 */
const scrollToBlock = (blockIndex: number) => {
  const behavior: ScrollBehavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
  document.getElementById(`block-${blockIndex}`)?.scrollIntoView({ behavior, block: "start" })
}

/**
 * 読み上げ中の段落（activeBlockIndex）を追って本文をスクロールし、利用者がホイール・タッチ・キーで本文を動かしたら追うのをやめる。
 * 追っているか、本文に付ける wheel・touchmove の handler、追うのを再開する関数を返す。読み上げが終わると追う状態に戻す
 */
export function useReadingAutoScroll(activeBlockIndex: number | null): {
  isFollowing: boolean
  /**
   * 本文のスクロール領域（main）に付ける
   */
  scrollHandlers: { onTouchMove: () => void, onWheel: () => void }
  resumeFollowing: () => void
} {
  const [isFollowing, setIsFollowing] = useState(true)
  const [previousBlockIndex, setPreviousBlockIndex] = useState(activeBlockIndex)
  const isReading = activeBlockIndex !== null

  /**
   * 読み上げが終わったら追う状態に戻す（描画中に前の値と比べて直す。Effect で直すと 1 回余分に描き直すため）
   */
  if (previousBlockIndex !== activeBlockIndex) {
    setPreviousBlockIndex(activeBlockIndex)
    if (activeBlockIndex === null) setIsFollowing(true)
  }

  useEffect(() => {
    if (activeBlockIndex === null || !isFollowing) return
    scrollToBlock(activeBlockIndex)
  }, [activeBlockIndex, isFollowing])

  /**
   * scrollIntoView が起こすスクロールは scroll イベントだけなので、利用者が動かしたことは wheel / touchmove / キーで見分ける
   */
  useEffect(() => {
    if (!isReading) return
    /**
     * 本文をスクロールするキー（SCROLL_KEYS）が押されたら、段落を追うのをやめる。IME の変換中・修飾キーつき・入力欄のキーと、押せる要素での Space は見ない
     */
    const stopOnScrollKey = (event: KeyboardEvent) => {
      /**
       * 入力欄で打ったキーはスクロールではない
       */
      if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return
      /**
       * ボタン・リンクにフォーカスがあるときの Space は押す操作で、スクロールしない
       */
      if (event.key === " " && isActivatableTarget(event.target)) return
      if (SCROLL_KEYS.includes(event.key)) setIsFollowing(false)
    }
    window.addEventListener("keydown", stopOnScrollKey)
    return () => window.removeEventListener("keydown", stopOnScrollKey)
  }, [isReading])

  const scrollHandlers = useMemo(() => {
    /**
     * 読み上げ中なら、段落を追うのをやめる
     */
    const stopFollowing = () => {
      if (isReading) setIsFollowing(false)
    }
    return { onTouchMove: stopFollowing, onWheel: stopFollowing }
  }, [isReading])

  /**
   * 段落を追う状態に戻す。追っていなかったときは、上の Effect がすぐに読み上げ中の段落までスクロールする
   */
  const resumeFollowing = useCallback(() => setIsFollowing(true), [])

  return { isFollowing, resumeFollowing, scrollHandlers }
}
