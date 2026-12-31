"use client"

import { useState, useSyncExternalStore } from "react"

export type HudHold = ReturnType<typeof createHudHold>

/**
 * HUD の札 1 種類（XP など）に出す値を、前の値のまま止めておく入れ物を作る。hold で止め、release で解く。
 * 札の要素も覚え、画面に出ている札を探せる
 */
export const createHudHold = () => {
  let isHeld = false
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
     * 覚えている札の要素のうち、画面に描かれているもの（display: none の中に無いもの）を返す。無ければ null
     */
    findShownChip: (): HTMLElement | null => [...chipElements].find(element => element.getClientRects().length > 0) ?? null,
    /**
     * 止めて、購読している札に知らせる。止めていれば何もしない
     */
    hold: () => {
      if (isHeld) return
      isHeld = true
      notifyListeners()
    },
    /**
     * hold を呼んでから release を呼ぶまでの間は true を返す
     */
    readIsHeld: () => isHeld,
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
 * ナビの HUD の XP の札（累計とレベルの輪）を止めておく入れ物
 */
export const xpHudHold = createHudHold()

/**
 * HUD の札に出す値を返す。hudHold が止めている間は止める前に出していた値を返し続け、解けたら value を返す
 */
export function useHeldHudValue<T>(hudHold: HudHold, value: T): T {
  const isHeld = useSyncExternalStore(hudHold.subscribe, hudHold.readIsHeld, () => false)
  const [shownValue, setShownValue] = useState(value)
  if (!isHeld && shownValue !== value) setShownValue(value)
  return isHeld ? shownValue : value
}
