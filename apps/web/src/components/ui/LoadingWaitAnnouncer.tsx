"use client"

import { useEffect, useState } from "react"

/**
 * globals.css の .loading-wait-text-slow と .loading-wait-reload の animation-delay（5s・10s）と同じ時刻
 */
const SLOW_MS = 5000

const STUCK_MS = 10000

/**
 * 5 秒と 10 秒で読み上げの文を替え、10 秒で見えるようになる「もう一度読み込む」を置く。
 * 見せる時刻は CSS で決めるので、JS が読み込まれる前でもリンクは出て、押すと今の URL を開き直す
 */
export function LoadingWaitAnnouncer() {
  const [message, setMessage] = useState("")

  useEffect(() => {
    const slow = window.setTimeout(() => setMessage("時間がかかっています。もう少しお待ちください"), SLOW_MS)
    const stuck = window.setTimeout(() => setMessage("まだ読み込めていません。もう一度読み込むこともできます"), STUCK_MS)
    return () => {
      window.clearTimeout(slow)
      window.clearTimeout(stuck)
    }
  }, [])

  return (
    <>
      <p className="sr-only" role="status">{message}</p>
      <a className="loading-wait-reload pointer-events-auto inline-flex items-center px-3 text-sm font-semibold text-fg underline underline-offset-4 hover:text-primary" href="">
        もう一度読み込む
      </a>
    </>
  )
}
