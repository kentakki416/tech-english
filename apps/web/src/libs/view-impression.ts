/**
 * 見えたと数えるのに要る、要素が画面に入っている割合
 */
export const VIEW_IMPRESSION_MIN_VISIBLE_RATIO = 0.5

/**
 * 見えたと数えるのに要る、続けて画面に入っている時間
 */
export const VIEW_IMPRESSION_MIN_VISIBLE_MS = 1000

export type ViewImpressionTracker = {
  setPageVisible: (isPageVisible: boolean) => void
  setVisibleRatio: (visibleRatio: number) => void
  stop: () => void
}

/**
 * 要素が画面に VIEW_IMPRESSION_MIN_VISIBLE_RATIO 以上入った状態が VIEW_IMPRESSION_MIN_VISIBLE_MS 続いたら、onImpression を 1 回だけ呼ぶ見張りを作る。
 * 画面に入っている割合（setVisibleRatio）とタブが表示中か（setPageVisible）を受け取り、途中で外れたら数え直す。stop の後は呼ばない
 */
export const createViewImpressionTracker = ({ isPageVisible: initialPageVisible, onImpression }: {
  isPageVisible: boolean
  onImpression: () => void
}): ViewImpressionTracker => {
  let isPageVisible = initialPageVisible
  let visibleRatio = 0
  let isDone = false
  let timer: ReturnType<typeof setTimeout> | null = null

  /**
   * 数えている途中の時間を捨てる。数えていなければ何もしない
   */
  const clearTimer = (): void => {
    if (timer === null) return
    clearTimeout(timer)
    timer = null
  }

  /**
   * 見えている状態になったら数え始め、外れたら数えた時間を捨てる
   */
  const syncTimer = (): void => {
    if (isDone) return
    const isViewable = isPageVisible && visibleRatio >= VIEW_IMPRESSION_MIN_VISIBLE_RATIO
    if (!isViewable) {
      clearTimer()
      return
    }
    timer ??= setTimeout(() => {
      timer = null
      isDone = true
      onImpression()
    }, VIEW_IMPRESSION_MIN_VISIBLE_MS)
  }

  return {
    setPageVisible: (nextPageVisible) => {
      isPageVisible = nextPageVisible
      syncTimer()
    },
    setVisibleRatio: (nextVisibleRatio) => {
      visibleRatio = nextVisibleRatio
      syncTimer()
    },
    stop: () => {
      isDone = true
      clearTimer()
    },
  }
}
