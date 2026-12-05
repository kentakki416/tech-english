"use client"

import { useEffect, useState } from "react"

/**
 * 提出の直後として一度開いた挑戦。Next.js は戻る・進むで、`?from=submit` で描いた結果をキャッシュから出し直すので、
 * URL の印を消しても isJustSubmitted が true のまま来る。再読み込みで消えるが、再読み込みには印が無い
 */
const shownAttemptIds = new Set<number>()

/**
 * 提出の直後に、この結果を初めて開いたか。最初の描画の値を使い続け（印を消した後に取り直しがあっても動きの途中で止めない）、
 * URL の印を消す。router.replace はページを取り直すので使わない
 */
export function useIsFirstViewAfterSubmit(attemptId: number, isJustSubmitted: boolean): boolean {
  const [isFirstView] = useState(() => isJustSubmitted && !shownAttemptIds.has(attemptId))

  useEffect(() => {
    if (!isJustSubmitted) return
    shownAttemptIds.add(attemptId)
    window.history.replaceState(null, "", window.location.pathname)
  }, [attemptId, isJustSubmitted])

  return isFirstView
}
