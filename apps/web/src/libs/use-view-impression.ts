"use client"

import { type RefObject, useEffect, useEffectEvent } from "react"

import { measureNavBarHeights } from "./nav-bars"
import { createViewImpressionTracker, VIEW_IMPRESSION_MIN_VISIBLE_RATIO } from "./view-impression"

/**
 * ref の要素が画面に VIEW_IMPRESSION_MIN_VISIBLE_RATIO 以上入った状態が VIEW_IMPRESSION_MIN_VISIBLE_MS 続いたら、onImpression を 1 回だけ呼ぶ（数え方は createViewImpressionTracker）。
 * 640px 未満の上のバーと下のタブに隠れた部分は、画面に入っていないものとして数える。ブラウザのタブが隠れている間は数えない。IntersectionObserver の無い環境では呼ばない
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
    const navBarHeights = measureNavBarHeights()
    const observer = new IntersectionObserver(
      (entries) => {
        // 溜まった知らせが時刻の順にまとめて届くので、最後の知らせだけでなく、途中でしきい値を下回った知らせも渡して数え直させる
        for (const entry of entries) tracker.setVisibleRatio(entry.intersectionRatio)
      },
      {
        // 見張りを作ったときのバーの高さを使い、画面の幅が変わってバーが出入りしても作り直さない。
        // 640px をまたぐのは端末の向きを変えたときくらいなので、その後の数えずれは許す
        rootMargin: `${-navBarHeights.top}px 0px ${-navBarHeights.bottom}px 0px`,
        threshold: VIEW_IMPRESSION_MIN_VISIBLE_RATIO,
      },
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
