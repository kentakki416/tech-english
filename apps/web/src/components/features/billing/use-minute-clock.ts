import { useEffect, useState } from "react"

const MILLISECONDS_PER_MINUTE = 60_000

/**
 * initialTime（ISO 8601）から始め、端末の時刻で分が変わるたびに今の時刻へ進める時計。今の時刻（ISO 8601）を返す。
 * 描いた後に端末の今の分が initialTime の分と違えば、すぐ今の時刻にする。isPaused の間は進めず、動き出したときに分が変わっていればすぐ進める。
 * タブが見えるようになったときも今の時刻にする
 */
export const useMinuteClock = ({ initialTime, isPaused }: { initialTime: string, isPaused: boolean }): string => {
  const [currentTime, setCurrentTime] = useState(initialTime)

  useEffect(() => {
    if (isPaused) return
    const nowMs = Date.now()
    const isMinuteChanged = Math.floor(nowMs / MILLISECONDS_PER_MINUTE) !== Math.floor(Date.parse(currentTime) / MILLISECONDS_PER_MINUTE)
    const updateToNow = () => setCurrentTime(new Date().toISOString())
    /**
     * タブが見えていれば、今の時刻へ進める
     */
    const updateWhenVisible = () => {
      if (document.visibilityState === "visible") updateToNow()
    }
    const timeoutId = setTimeout(updateToNow, isMinuteChanged ? 0 : MILLISECONDS_PER_MINUTE - (nowMs % MILLISECONDS_PER_MINUTE))
    // 背景のタブではタイマーが遅れるので、見えるようになったときにも進める
    document.addEventListener("visibilitychange", updateWhenVisible)
    return () => {
      clearTimeout(timeoutId)
      document.removeEventListener("visibilitychange", updateWhenVisible)
    }
  }, [currentTime, isPaused])

  return currentTime
}
