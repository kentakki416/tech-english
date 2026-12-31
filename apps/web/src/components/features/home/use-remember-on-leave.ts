"use client"

import { useEffect, useRef } from "react"

import type { SeenStore } from "@/libs/seen-store"

/**
 * isActive の間に、ページを閉じた（pagehide）かアンマウントしたら、value を見たものとして store に覚える
 */
export function useRememberOnLeave({ isActive, store, value }: { isActive: boolean, store: SeenStore, value: string }) {
  const pendingRef = useRef<number | null>(null)

  useEffect(() => {
    if (!isActive) return
    if (pendingRef.current !== null) {
      window.clearTimeout(pendingRef.current)
      pendingRef.current = null
    }
    /**
     * value を見たものとして store に書く
     */
    const remember = () => store.recordSeen(value)
    // 開いている間に覚えると、store の変化で描き直したときに出したものが途中で消えるので、離れるときに覚える
    window.addEventListener("pagehide", remember)
    return () => {
      window.removeEventListener("pagehide", remember)
      // 開発の Strict Mode が effect を setup → 後片付け → setup と動かすので、後片付けで直接書くと開いた瞬間に消える。
      // setTimeout(0) に回し、次の setup で取り消す
      pendingRef.current = window.setTimeout(remember, 0)
    }
  }, [isActive, store, value])
}
