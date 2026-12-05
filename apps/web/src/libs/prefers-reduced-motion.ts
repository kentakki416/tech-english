"use client"

import { useSyncExternalStore } from "react"

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

const subscribe = (listener: () => void) => {
  const media = window.matchMedia(REDUCED_MOTION_QUERY)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}

export const readPrefersReducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches

/**
 * サーバーの描画とハイドレーションの間は false（動く側）を返す
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, readPrefersReducedMotion, () => false)
}
