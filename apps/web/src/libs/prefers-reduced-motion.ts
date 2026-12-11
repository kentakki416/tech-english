"use client"

import { useSyncExternalStore } from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

/**
 * OS の「視差効果を減らす」設定（prefers-reduced-motion）の変化を購読し、購読を解く関数を返す
 */
const subscribeReducedMotionChange = (listener: () => void) => {
  const reducedMotionMedia = window.matchMedia(REDUCED_MOTION_QUERY)
  reducedMotionMedia.addEventListener("change", listener)
  return () => reducedMotionMedia.removeEventListener("change", listener)
}

/**
 * 利用者が OS で動きを減らす設定（prefers-reduced-motion: reduce）にしているかを、今の値で返す
 */
export const readPrefersReducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches

/**
 * 利用者が OS で動きを減らす設定にしているかを返し、設定が変わったら描き直す。サーバーの描画と hydration の間は false（動く側）を返す
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotionChange, readPrefersReducedMotion, () => false)
}
