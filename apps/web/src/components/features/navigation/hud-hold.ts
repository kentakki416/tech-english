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
 * 札の要素も覚え、画面に出ている札を探せる。markLanded で演出が着いたことを覚え、その後に札に出す値が替わったら、画面に出ている札で知らせる
 */
export const createHudHold = () => {
  let isHeld = false
  let landing: { deadline: number, onShownValueChange: (chip: HTMLElement) => void } | null = null
  const listeners = new Set<() => void>()
  const chipElements = new Set<HTMLElement>()

  /**
   * 止めているかが変わったことを、購読している札に知らせる
   */
  const notifyListeners = () => {
    for (const listener of listeners) listener()
  }

  /**
   * 覚えている札の要素のうち、画面に描かれているもの（display: none の中に無いもの）を返す。無ければ null
   */
  const findShownChip = (): HTMLElement | null => [...chipElements].find(element => element.getClientRects().length > 0) ?? null

  return {
    findShownChip,
    /**
     * 止めて、購読している札に知らせる。前に覚えた着いたことは忘れる。止めていれば知らせない
     */
    hold: () => {
      landing = null
      if (isHeld) return
      isHeld = true
      notifyListeners()
    },
    /**
     * hold を呼んでから release を呼ぶまでの間は true を返す
     */
    isHeld: () => isHeld,
    /**
     * 演出が札に着いたことを覚え、LANDING_WAIT_MS のうちに札に出す値が替わったら、画面に出ている札を渡して onShownValueChange を 1 回だけ呼ぶようにする
     */
    markLanded: (onShownValueChange: (chip: HTMLElement) => void) => {
      landing = { deadline: performance.now() + LANDING_WAIT_MS, onShownValueChange }
    },
    /**
     * 札に出す値が替わったことを受け取る。markLanded で覚えた着いたことがあれば忘れ、LANDING_WAIT_MS のうちで画面に出ている札があれば、その札を渡して onShownValueChange を呼ぶ
     */
    notifyShownValueChange: () => {
      const pendingLanding = landing
      landing = null
      const shownChip = findShownChip()
      if (pendingLanding === null || performance.now() > pendingLanding.deadline || shownChip === null) return
      pendingLanding.onShownValueChange(shownChip)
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
