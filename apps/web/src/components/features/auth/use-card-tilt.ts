"use client"

import { type RefObject, useEffect, useRef } from "react"

/**
 * 傾きの最大の角度（度）。カードの端にマウスを置いたときにこの角度になる
 */
const MAX_TILT_DEG = 6

/**
 * 利用者が「視差効果を減らす」を設定していれば true を返す
 */
const isReducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * value を 0 以上 1 以下に収めて返す
 */
const clampToUnit = (value: number): number => Math.min(Math.max(value, 0), 1)

/**
 * 要素の data-tilting を "false" にし、子のカードを CSS の transition で平らに戻して光を消す
 */
const resetTilt = (element: HTMLElement) => {
  element.dataset.tilting = "false"
}

/**
 * 返す ref を付けた要素（傾けない枠）の上でマウスを動かすと、カーソルの位置に合わせて傾きと光の位置を要素に書き込み、マウスが外れたら平らに戻す
 *
 * - `data-tilting`: マウスで傾けている間は "true"。子は group-data で傾き・光を切り替える
 * - `--tilt-rotate-x` / `--tilt-rotate-y`: 傾き（deg）。カーソルのある側が奥に沈む向き
 * - `--tilt-glare-x` / `--tilt-glare-y`: 光の中心（%）
 *
 * 書き込みは requestAnimationFrame で 1 フレーム 1 回にまとめる。タッチ（マウス以外）と「視差効果を減らす」では傾けず、isPaused の間は今の角度のまま止める
 */
export function useCardTilt<T extends HTMLElement>(isPaused: boolean): RefObject<T | null> {
  const tiltFrameRef = useRef<T>(null)
  const isPausedRef = useRef(isPaused)
  const isPointerInsideRef = useRef(false)

  useEffect(() => {
    const element = tiltFrameRef.current
    if (!element) return
    let frameId: number | null = null
    let lastPointerPosition: { clientX: number, clientY: number } | null = null

    /**
     * 最後に受け取ったカーソルの位置から傾きと光の中心を求め、要素の CSS 変数に書き込んで data-tilting を "true" にする。
     * カーソルの位置が無いときと止めている間は何もしない
     */
    const writeTilt = () => {
      frameId = null
      if (!lastPointerPosition || isPausedRef.current) return
      /**
       * 角度は傾けない枠の位置から求める。傾けたカード自身の位置で求めると、傾くたびに位置が変わって揺れるため
       */
      const rect = element.getBoundingClientRect()
      const pointerXRatio = clampToUnit((lastPointerPosition.clientX - rect.left) / rect.width)
      const pointerYRatio = clampToUnit((lastPointerPosition.clientY - rect.top) / rect.height)
      element.style.setProperty("--tilt-rotate-x", `${((0.5 - pointerYRatio) * 2 * MAX_TILT_DEG).toFixed(2)}deg`)
      element.style.setProperty("--tilt-rotate-y", `${((pointerXRatio - 0.5) * 2 * MAX_TILT_DEG).toFixed(2)}deg`)
      element.style.setProperty("--tilt-glare-x", `${(pointerXRatio * 100).toFixed(1)}%`)
      element.style.setProperty("--tilt-glare-y", `${(pointerYRatio * 100).toFixed(1)}%`)
      element.dataset.tilting = "true"
    }

    /**
     * マウスが動いたらカーソルの位置を覚え、次のフレームで writeTilt を 1 回だけ呼ぶよう予約する。マウス以外と「視差効果を減らす」のときは何もしない
     */
    const tiltOnMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || isReducedMotion()) return
      isPointerInsideRef.current = true
      lastPointerPosition = { clientX: event.clientX, clientY: event.clientY }
      /**
       * React の state は使わずに DOM に直接書き、1 フレーム 1 回にまとめる（マウスが動くたびに描き直さない）
       */
      if (frameId === null) frameId = requestAnimationFrame(writeTilt)
    }

    /**
     * マウスが外れたら、予約した書き込みを取り消して平らに戻す。止めている間は今の角度のまま残す
     */
    const resetTiltOnLeave = () => {
      isPointerInsideRef.current = false
      if (isPausedRef.current) return
      if (frameId !== null) cancelAnimationFrame(frameId)
      frameId = null
      resetTilt(element)
    }

    element.addEventListener("pointermove", tiltOnMove)
    element.addEventListener("pointerleave", resetTiltOnLeave)
    return () => {
      element.removeEventListener("pointermove", tiltOnMove)
      element.removeEventListener("pointerleave", resetTiltOnLeave)
      if (frameId !== null) cancelAnimationFrame(frameId)
    }
  }, [])

  /**
   * 止めている間にマウスが外れていたら、再開したときに平らに戻す（外れたときの pointerleave は止めている間に来て捨てている）
   */
  useEffect(() => {
    isPausedRef.current = isPaused
    if (!isPaused && !isPointerInsideRef.current && tiltFrameRef.current) resetTilt(tiltFrameRef.current)
  }, [isPaused])

  return tiltFrameRef
}
