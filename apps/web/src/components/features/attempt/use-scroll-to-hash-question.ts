"use client"

import { useEffect } from "react"

import { readPrefersReducedMotion } from "@/libs/prefers-reduced-motion"

/**
 * 開いたときの URL の hash が設問（`#question-<id>`）を指していれば、描いた後に 1 回、その設問の要素を画面の上端へスクロールする。動きを減らす設定なら一度に移す
 */
export function useScrollToHashQuestion() {
  useEffect(() => {
    /**
     * 結果の頁は読み込み中の画面を先に出すので、Next の hash のスクロールは設問を描く前に終わり、設問まで届かない
     */
    const { hash } = window.location
    if (!hash.startsWith("#question-")) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: readPrefersReducedMotion() ? "auto" : "smooth", block: "start" })
  }, [])
}
