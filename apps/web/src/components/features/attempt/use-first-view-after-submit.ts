"use client"

import { useEffect, useState } from "react"

/**
 * 提出の直後として一度開いた挑戦。Next.js は戻る・進むで、`?from=submit` で描いた結果をキャッシュから出し直すので、
 * URL の印を消しても isJustSubmitted が true のまま来る。再読み込みで消えるが、再読み込みには印が無い
 */
const shownAttemptIds = new Set<number>()

/**
 * 提出の直後に、この挑戦の結果を初めて開いたかを返す。最初の描画で決めた値を返し続け、描画の後に挑戦を shownAttemptIds に足して URL の印（`?from=submit`）を消す
 */
export function useIsFirstViewAfterSubmit(attemptId: number, isJustSubmitted: boolean): boolean {
  /**
   * 印を消した後に取り直しがあっても、動きの途中で止めないよう最初の描画の値を使い続ける
   */
  const [isFirstView] = useState(() => isJustSubmitted && !shownAttemptIds.has(attemptId))

  useEffect(() => {
    if (!isJustSubmitted) return
    shownAttemptIds.add(attemptId)
    /**
     * router.replace はページを取り直すので使わない
     */
    window.history.replaceState(null, "", window.location.pathname)
  }, [attemptId, isJustSubmitted])

  return isFirstView
}
