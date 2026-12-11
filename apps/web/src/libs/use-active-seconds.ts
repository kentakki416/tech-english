"use client"

import { useEffect, useRef, useState } from "react"

/**
 * 経過を確かめる間隔。表示の秒が実際の 1 秒の境目から大きくずれないよう 1 秒より細かくする
 */
const TICK_INTERVAL_MS = 250

/**
 * 1 回の確かめで数える上限。端末のスリープなどで間が空いたときに、その間を数えないようにする
 */
const MAX_TICK_MS = 2000

/**
 * 画面を見ていた秒数を返す。画面が表示中（document.visibilityState === "visible"）かつ isRunning の間だけ進み、
 * initialSeconds（端末に保存していた経過）にこの画面で数えた秒数を足して返す
 */
export function useActiveSeconds({ initialSeconds, isRunning }: { initialSeconds: number, isRunning: boolean }): number {
  const [countedSeconds, setCountedSeconds] = useState(0)
  /**
   * この画面で数えたミリ秒（端数を含む）。描画には使わない
   */
  const countedMsRef = useRef(0)

  useEffect(() => {
    if (!isRunning) return

    /**
     * 画面が非表示の間は null（その間は数えない）
     */
    let lastCountedAt: number | null = document.visibilityState === "visible" ? performance.now() : null

    /**
     * 前に数えた時刻からの経過（MAX_TICK_MS まで）を、この画面で数えた時間に足して表示の秒数を更新する。
     * 次に数える起点は、画面が表示中なら今、非表示なら null にする
     */
    const accumulateActiveTime = () => {
      const now = performance.now()
      if (lastCountedAt !== null) {
        /**
         * 1 秒ごとに足さずに実際の経過時間を積算し、一時停止やタブの切り替えで端数を失わないようにする
         */
        countedMsRef.current += Math.min(now - lastCountedAt, MAX_TICK_MS)
        setCountedSeconds(Math.floor(countedMsRef.current / 1000))
      }
      lastCountedAt = document.visibilityState === "visible" ? now : null
    }

    const timer = window.setInterval(accumulateActiveTime, TICK_INTERVAL_MS)
    document.addEventListener("visibilitychange", accumulateActiveTime)
    return () => {
      /**
       * 止める直前までの端数を足しておく（表示は再開後の次の確かめで追いつく）
       */
      if (lastCountedAt !== null) countedMsRef.current += Math.min(performance.now() - lastCountedAt, MAX_TICK_MS)
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", accumulateActiveTime)
    }
  }, [isRunning])

  return initialSeconds + countedSeconds
}
