"use client"

import { type RefObject, useEffect, useEffectEvent, useRef } from "react"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

import {
  appendCardSwipeSample,
  calculateCardSwipeLabelOpacity,
  calculateCardSwipeSpeed,
  calculateCardSwipeTilt,
  type CardSwipeSample,
  decideCardSwipeGrade,
  isBeyondTapSlop,
} from "@/features/vocabulary/card-swipe"
import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

type Grade = ReviewVocabularyCardRequest["grade"]

/**
 * 真ん中へ戻る時間（CARD_SWIPE_CLASS の returning の duration と同じ）
 */
const RETURN_DURATION_MS = 180

const SWIPE_STYLE_PROPERTIES = ["--swipe-x", "--swipe-tilt", "--swipe-forgot", "--swipe-remembered"]

/**
 * useCardSwipe の ref を付けた要素のクラス。動かしている間は指に付いて動いて傾き、文字を選ばない。離して答えなかったときは ease-back で真ん中へ戻る。
 * 動きを減らす設定では、戻るのを動きにせずに切り替える（傾きは useCardSwipe が 0 にする）
 */
export const CARD_SWIPE_CLASS = "data-[swipe=dragging]:translate-x-(--swipe-x) data-[swipe=dragging]:rotate-(--swipe-tilt) data-[swipe=dragging]:transition-none data-[swipe=dragging]:select-none motion-safe:data-[swipe=returning]:transition-[translate,rotate] motion-safe:data-[swipe=returning]:duration-180 motion-safe:data-[swipe=returning]:ease-back"

/**
 * useCardSwipe の ref を付けた要素の中に置く、答えの向きの札の不透明度。真ん中へ戻る間は、戻る動きと同じ時間で消える
 */
export const CARD_SWIPE_LABEL_CLASS: Record<Grade, string> = {
  forgot: "opacity-[var(--swipe-forgot,0)] motion-safe:group-data-[swipe=returning]/swipe:transition-opacity motion-safe:group-data-[swipe=returning]/swipe:duration-180",
  remembered: "opacity-[var(--swipe-remembered,0)] motion-safe:group-data-[swipe=returning]/swipe:transition-opacity motion-safe:group-data-[swipe=returning]/swipe:duration-180",
}

/**
 * 返す ref を付けた要素（カード。`group/swipe` と CARD_SWIPE_CLASS を付ける）を、isEnabled の間だけ指やマウスで横に動かせるようにする。
 * 8px を超えて動かすとカードが指に付いて動き、離したときに 96px か 0.5px/ms を超えていれば onSwipe に答え（右は覚えた、左はまだ）を渡し、
 * 超えていなければ真ん中へ戻す。8px を超えて動かした後に指やマウスで起きた click は、要素の中に届けない
 *
 * - `data-swipe`: 動かしている間は "dragging"、真ん中へ戻る間は "returning"
 * - `--swipe-x` / `--swipe-tilt`: 動かした量（px）と傾き（deg。動きを減らす設定では 0）
 * - `--swipe-forgot` / `--swipe-remembered`: 答えの向きの札の不透明度
 */
export function useCardSwipe<T extends HTMLElement>({ isEnabled, onSwipe }: { isEnabled: boolean, onSwipe: (grade: Grade) => void }): RefObject<T | null> {
  const swipeElementRef = useRef<T>(null)
  const isSwipeEnabled = useEffectEvent(() => isEnabled)
  const answerBySwipe = useEffectEvent((grade: Grade) => onSwipe(grade))

  useEffect(() => {
    const element = swipeElementRef.current
    if (!element) return
    let gesture: { isDragging: boolean, isTiltDisabled: boolean, pointerId: number, samples: CardSwipeSample[], startX: number } | null = null
    let hasDragged = false
    let returnTimerId: number | null = null

    /**
     * 書き込んだ状態と値をすべて消し、要素のクラスのとおりの位置に戻す
     */
    const clearSwipe = () => {
      if (returnTimerId !== null) window.clearTimeout(returnTimerId)
      returnTimerId = null
      delete element.dataset.swipe
      for (const property of SWIPE_STYLE_PROPERTIES) element.style.removeProperty(property)
    }

    /**
     * 札を消して真ん中へ戻し、戻り終わったら書き込んだ値を消す
     */
    const returnToCenter = () => {
      element.dataset.swipe = "returning"
      element.style.setProperty("--swipe-forgot", "0")
      element.style.setProperty("--swipe-remembered", "0")
      returnTimerId = window.setTimeout(clearSwipe, RETURN_DURATION_MS)
    }

    /**
     * 主の指（マウスは左ボタン）で押したら、動かせる間だけ押した位置を覚える。カードを動かすのは 8px を超えて動かしてから
     */
    const startGesture = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return
      hasDragged = false
      gesture = isSwipeEnabled()
        ? { isDragging: false, isTiltDisabled: readPrefersReducedMotion(), pointerId: event.pointerId, samples: [{ time: event.timeStamp, x: event.clientX }], startX: event.clientX }
        : null
    }

    /**
     * 押したまま動かしたら、8px を超えた後はカードを指の位置へ動かして傾け、札の不透明度を書き込む。
     * 使えなくなった（キーで答えた・めくり直した）ときと、マウスのボタンが離れていたときは、動かすのをやめる
     */
    const followPointer = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      if (!isSwipeEnabled() || event.buttons === 0) {
        gesture = null
        clearSwipe()
        return
      }
      const offsetX = event.clientX - gesture.startX
      gesture.samples = appendCardSwipeSample(gesture.samples, { time: event.timeStamp, x: event.clientX })
      if (!gesture.isDragging) {
        if (!isBeyondTapSlop(offsetX)) return
        gesture.isDragging = true
        hasDragged = true
        clearSwipe()
        /**
         * 押した時ではなく動かし始めてから捕まえる。押した時に捕まえると、click が押した子（発音のボタン）に届かなくなるため
         */
        element.setPointerCapture(event.pointerId)
        element.dataset.swipe = "dragging"
        /**
         * マウスで 8px までに選び始めた文字を消す（以降は dragging の select-none で選ばない）
         */
        window.getSelection()?.removeAllRanges()
      }
      const labelOpacity = calculateCardSwipeLabelOpacity(offsetX)
      element.style.setProperty("--swipe-x", `${offsetX}px`)
      element.style.setProperty("--swipe-tilt", `${gesture.isTiltDisabled ? 0 : calculateCardSwipeTilt(offsetX)}deg`)
      element.style.setProperty("--swipe-forgot", String(labelOpacity.forgot))
      element.style.setProperty("--swipe-remembered", String(labelOpacity.remembered))
    }

    /**
     * 離したら、動かした量と離す直前の速さで答えるかを決める。答えるなら onSwipe に渡し、答えないなら真ん中へ戻す。
     * 動かしている間に使えなくなっていたら、書き込んだ値を消すだけにする
     */
    const releaseGesture = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      const { isDragging, samples, startX } = gesture
      gesture = null
      if (!isDragging) return
      if (!isSwipeEnabled()) {
        clearSwipe()
        return
      }
      const grade = decideCardSwipeGrade({
        offsetX: event.clientX - startX,
        speedPxPerMs: calculateCardSwipeSpeed(appendCardSwipeSample(samples, { time: event.timeStamp, x: event.clientX })),
      })
      if (grade === null) {
        returnToCenter()
        return
      }
      /**
       * data-swipe だけを外して札の不透明度は残し、onSwipe で替わる要素のクラスの位置へ、離した位置から transition で移らせる
       */
      delete element.dataset.swipe
      answerBySwipe(grade)
    }

    /**
     * 動かし始める前に要素から外れたら、押した位置を忘れる
     */
    const forgetUnstartedGesture = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.pointerId || gesture.isDragging) return
      /**
       * 捕まえる前は、外で離した pointerup が要素に届かない。覚えたままだと、後で外から押したまま入ったときに、押した位置から動いたと数えてしまう
       */
      gesture = null
    }

    /**
     * ブラウザが縦のスクロールに使った（pointercancel）ときは、動かしていたら真ん中へ戻す
     */
    const cancelGesture = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.pointerId) return
      const { isDragging } = gesture
      gesture = null
      if (isDragging) returnToCenter()
    }

    /**
     * 動かした後に指やマウスで起きた click を、要素の中（カードをめくる・発音のボタン）に届く前に止める
     */
    const stopClickAfterDrag = (event: MouseEvent) => {
      /**
       * キーボードや読み上げの操作で起きた click（detail が 0）は止めない。タッチで動かした後は click が来ず、hasDragged が次に押すまで残るため
       */
      if (!hasDragged || event.detail === 0) return
      hasDragged = false
      event.stopPropagation()
    }

    element.addEventListener("pointerdown", startGesture)
    element.addEventListener("pointermove", followPointer)
    element.addEventListener("pointerup", releaseGesture)
    element.addEventListener("pointerleave", forgetUnstartedGesture)
    element.addEventListener("pointercancel", cancelGesture)
    element.addEventListener("click", stopClickAfterDrag, { capture: true })
    return () => {
      element.removeEventListener("pointerdown", startGesture)
      element.removeEventListener("pointermove", followPointer)
      element.removeEventListener("pointerup", releaseGesture)
      element.removeEventListener("pointerleave", forgetUnstartedGesture)
      element.removeEventListener("pointercancel", cancelGesture)
      element.removeEventListener("click", stopClickAfterDrag, { capture: true })
      if (returnTimerId !== null) window.clearTimeout(returnTimerId)
    }
  }, [])

  /**
   * 動かしている間・戻る間にキーやボタンで答えた・めくり直したときは、動かしている位置（data-swipe）を外して札を消し、要素のクラスの位置へ今の位置から移らせる
   */
  useEffect(() => {
    const element = swipeElementRef.current
    if (isEnabled || !element?.dataset.swipe) return
    delete element.dataset.swipe
    element.style.setProperty("--swipe-forgot", "0")
    element.style.setProperty("--swipe-remembered", "0")
  }, [isEnabled])

  return swipeElementRef
}
