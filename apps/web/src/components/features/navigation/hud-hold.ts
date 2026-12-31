"use client"

import { useState, useSyncExternalStore } from "react"

/**
 * 着いた印を立ててから、札の値が替わるのを待つ長さ。新しい値を届ける再描画が api の遅れ（コールドスタートなど）で遅れても間に合う長さにし、
 * これを過ぎて替わった値は、着いた後の値として扱わない
 */
const LANDING_WAIT_MS = 5000

export type HudHold = ReturnType<typeof createHudHold>

/**
 * HUD の札 1 種類（XP など）に出す値を、前の値のまま止めておく入れ物を作る。hold で止め、release で解く。
 * 札の要素も覚え、画面に出ている札を探せる。markLanded で立てた印は、次に札の値が替わったときに consumeLanding で 1 回だけ受け取れる
 */
export const createHudHold = () => {
  let isHeld = false
  let landingDeadline: number | null = null
  const listeners = new Set<() => void>()
  const chipElements = new Set<HTMLElement>()

  /**
   * 止めているかが変わったことを、購読している札に知らせる
   */
  const notifyListeners = () => {
    for (const listener of listeners) listener()
  }

  return {
    /**
     * 着いた印が立っていて、立ててから LANDING_WAIT_MS 以内なら true を返す。印は返したときに消す
     */
    consumeLanding: (): boolean => {
      const isLanding = landingDeadline !== null && performance.now() <= landingDeadline
      landingDeadline = null
      return isLanding
    },
    /**
     * 覚えている札の要素のうち、画面に描かれているもの（display: none の中に無いもの）を返す。無ければ null
     */
    findShownChip: (): HTMLElement | null => [...chipElements].find(element => element.getClientRects().length > 0) ?? null,
    /**
     * 止めて、購読している札に知らせる。前の着いた印は消す。止めていれば知らせない
     */
    hold: () => {
      landingDeadline = null
      if (isHeld) return
      isHeld = true
      notifyListeners()
    },
    /**
     * hold を呼んでから release を呼ぶまでの間は true を返す
     */
    isHeld: () => isHeld,
    /**
     * 演出が札に着いたことを、次に札の値が替わったときに受け取れるように印を立てる
     */
    markLanded: () => {
      landingDeadline = performance.now() + LANDING_WAIT_MS
    },
    /**
     * 札の要素を覚える ref のコールバック。外すときの関数を返す
     */
    registerChip: (element: HTMLElement | null) => {
      if (element === null) return
      chipElements.add(element)
      return () => {
        chipElements.delete(element)
      }
    },
    /**
     * 解いて、購読している札に知らせる。止めていなければ何もしない
     */
    release: () => {
      if (!isHeld) return
      isHeld = false
      notifyListeners()
    },
    /**
     * 止めているかが変わったときに呼ぶ listener を足す。外す関数を返す
     */
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/**
 * HUD の札に出す値を返す。hudHold が止めている間は止める前に出していた値を返し続け、解けたら value を返す
 */
export function useHeldHudValue<T>(hudHold: HudHold, value: T): T {
  const isHeld = useSyncExternalStore(hudHold.subscribe, hudHold.isHeld, () => false)
  const [shownValue, setShownValue] = useState(value)
  if (!isHeld && shownValue !== value) setShownValue(value)
  return isHeld ? shownValue : value
}
