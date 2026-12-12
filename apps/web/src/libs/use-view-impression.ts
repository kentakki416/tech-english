"use client"

import { type RefObject, useEffect, useEffectEvent } from "react"

import { createViewImpressionTracker, VIEW_IMPRESSION_MIN_VISIBLE_RATIO } from "./view-impression"

/**
 * ref の要素が画面に半分以上、1 秒以上入ったら onImpression を 1 回だけ呼ぶ（数え方は createViewImpressionTracker）。
 * タブが隠れている間は数えない。IntersectionObserver の無い環境では呼ばない
 */
export function useViewImpression(ref: RefObject<HTMLElement | null>, onImpression: () => void): void {
  const handleImpression = useEffectEvent(onImpression)

  useEffect(() => {
    const element = ref.current
    if (element === null || typeof IntersectionObserver === "undefined") return

    const tracker = createViewImpressionTracker({
      isPageVisible: document.visibilityState === "visible",
      onImpression: () => handleImpression(),
    })
    const observer = new IntersectionObserver(
      (entries) => {
        /**
         * 溜まった知らせが時刻の順にまとめて届くので、途中で半分を割った知らせも渡して 1 秒を数え直させる
         */
        for (const entry of entries) tracker.setVisibleRatio(entry.intersectionRatio)
      },
      { threshold: VIEW_IMPRESSION_MIN_VISIBLE_RATIO },
    )
    const syncPageVisibility = (): void => tracker.setPageVisible(document.visibilityState === "visible")

    observer.observe(element)
    document.addEventListener("visibilitychange", syncPageVisibility)
    return () => {
      tracker.stop()
      observer.disconnect()
      document.removeEventListener("visibilitychange", syncPageVisibility)
    }
  }, [ref])
}
