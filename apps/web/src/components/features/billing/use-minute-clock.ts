import { useEffect, useRef, useState } from "react"

const MILLISECONDS_PER_MINUTE = 60_000

/**
 * サーバーが画面を描いた時刻（initialTime。ISO 8601）から始め、分が変わるたびに今の時刻へ進める時計。今の時刻（ISO 8601）を返す。
 * 端末の時計のずれは、初めて描いたときのサーバーの時刻との差で直す。isPaused の間は進めず、動き出したときに分が変わっていればすぐ進める。
 * タブが見えるようになったときも今の時刻にする
 */
export const useMinuteClock = ({ initialTime, isPaused }: { initialTime: string, isPaused: boolean }): string => {
  const [currentTime, setCurrentTime] = useState(initialTime)
  const serverClockOffsetMsRef = useRef<number | null>(null)

  useEffect(() => {
    serverClockOffsetMsRef.current ??= Date.parse(initialTime) - Date.now()
    if (isPaused) return
    const serverClockOffsetMs = serverClockOffsetMsRef.current
    const serverNowMs = Date.now() + serverClockOffsetMs
    const isMinuteChanged = Math.floor(serverNowMs / MILLISECONDS_PER_MINUTE) !== Math.floor(Date.parse(currentTime) / MILLISECONDS_PER_MINUTE)
    const updateToNow = () => setCurrentTime(new Date(Date.now() + serverClockOffsetMs).toISOString())
    /**
     * 背景のタブではタイマーが遅れるので、見えるようになったときにも進める
     */
    const updateWhenVisible = () => {
      if (document.visibilityState === "visible") updateToNow()
    }
    const timeoutId = setTimeout(updateToNow, isMinuteChanged ? 0 : MILLISECONDS_PER_MINUTE - (serverNowMs % MILLISECONDS_PER_MINUTE))
    document.addEventListener("visibilitychange", updateWhenVisible)
    return () => {
      clearTimeout(timeoutId)
      document.removeEventListener("visibilitychange", updateWhenVisible)
    }
  }, [currentTime, initialTime, isPaused])

  return currentTime
}
