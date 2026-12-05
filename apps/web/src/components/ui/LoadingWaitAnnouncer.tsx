"use client"

import { useEffect, useRef, useState } from "react"

/**
 * globals.css の .loading-wait-text-slow と .loading-wait-reload の animation-delay（5s・10s）と同じ時刻
 */
const SLOW_MS = 5000

const STUCK_MS = 10000

/**
 * 待ちの表示（親の .loading-wait）の CSS の animation が始まってからの経過。
 * 初めて開いたときは JS の読み込みの分だけ hydration が遅れるので、hydration からではなく、見える文と同じ CSS の時計で数える。
 * animation を読めない環境（テストの jsdom など）では 0
 */
const measureElapsedSinceShownMs = (element: HTMLElement | null) => {
  const startTime = element?.parentElement?.getAnimations?.()[0]?.startTime
  const now = document.timeline?.currentTime
  return typeof startTime === "number" && typeof now === "number" ? Math.max(0, now - startTime) : 0
}

/**
 * 5 秒と 10 秒で読み上げの文を替える。見える文は CSS で替わるので aria-hidden にし、読み上げはここで伝える
 */
export function LoadingWaitAnnouncer() {
  const [message, setMessage] = useState("")
  const statusRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const elapsed = measureElapsedSinceShownMs(statusRef.current)
    const slow = window.setTimeout(() => setMessage("時間がかかっています。もう少しお待ちください"), Math.max(0, SLOW_MS - elapsed))
    const stuck = window.setTimeout(() => setMessage("まだ読み込めていません。もう一度読み込むこともできます"), Math.max(0, STUCK_MS - elapsed))
    return () => {
      window.clearTimeout(slow)
      window.clearTimeout(stuck)
    }
  }, [])

  return <p ref={statusRef} className="sr-only" role="status">{message}</p>
}
