"use client"

import { useEffect, useRef, useState } from "react"

/**
 * globals.css の .loading-wait-text-slow と .loading-wait-reload の animation-delay（5s・10s）と同じ時刻
 */
const SLOW_MS = 5000

const STUCK_MS = 10000

/**
 * 待ちの表示（element の親の .loading-wait）の CSS の animation が始まってからの経過のミリ秒を返す。
 * animation を読めない環境（テストの jsdom など）では 0 を返す
 */
const measureElapsedSinceShownMs = (element: HTMLElement | null) => {
  /**
   * 初めて開いたときは JS の読み込みの分だけ hydration が遅れるので、hydration からではなく、見える文と同じ CSS の時計で数える
   */
  const startTime = element?.parentElement?.getAnimations?.()[0]?.startTime
  const now = document.timeline?.currentTime
  return typeof startTime === "number" && typeof now === "number" ? Math.max(0, now - startTime) : 0
}

/**
 * 待ちの表示の読み上げの文を、見えない status の領域に出す。待ちの表示が出てから 5 秒で「時間がかかっています」、
 * 10 秒で「まだ読み込めていません」の文に替える
 */
export function LoadingWaitAnnouncer() {
  const [message, setMessage] = useState("")
  const statusRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const elapsedSinceShownMs = measureElapsedSinceShownMs(statusRef.current)
    const slowMessageTimer = window.setTimeout(() => setMessage("時間がかかっています。もう少しお待ちください"), Math.max(0, SLOW_MS - elapsedSinceShownMs))
    const stuckMessageTimer = window.setTimeout(() => setMessage("まだ読み込めていません。もう一度読み込むこともできます"), Math.max(0, STUCK_MS - elapsedSinceShownMs))
    return () => {
      window.clearTimeout(slowMessageTimer)
      window.clearTimeout(stuckMessageTimer)
    }
  }, [])

  /**
   * 見える文は CSS で替わり読み上げから外しているので、読み上げはここで伝える
   */
  return <p ref={statusRef} className="sr-only" role="status">{message}</p>
}
