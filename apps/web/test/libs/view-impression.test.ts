import { createViewImpressionTracker } from "@/libs/view-impression"

/**
 * タブが表示中の見張りを作り、onImpression の呼び出しを数える関数と一緒に返す
 */
const createTracker = () => {
  const onImpression = vi.fn()
  return { onImpression, tracker: createViewImpressionTracker({ isPageVisible: true, onImpression }) }
}

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("createViewImpressionTracker", () => {
  describe("正常系", () => {
    it("半分以上が 1 秒続けて画面に入ったら、1 回だけ呼ぶ", () => {
      const { onImpression, tracker } = createTracker()

      tracker.setVisibleRatio(0.5)
      vi.advanceTimersByTime(999)
      expect(onImpression).not.toHaveBeenCalled()

      vi.advanceTimersByTime(1)
      expect(onImpression).toHaveBeenCalledTimes(1)

      tracker.setVisibleRatio(0)
      tracker.setVisibleRatio(1)
      vi.advanceTimersByTime(5000)
      expect(onImpression).toHaveBeenCalledTimes(1)
    })

    it("1 秒たつ前に半分を割ったら呼ばず、また入ったら 1 秒を数え直す", () => {
      const { onImpression, tracker } = createTracker()

      tracker.setVisibleRatio(0.8)
      vi.advanceTimersByTime(900)
      tracker.setVisibleRatio(0.3)
      vi.advanceTimersByTime(5000)
      expect(onImpression).not.toHaveBeenCalled()

      tracker.setVisibleRatio(0.6)
      vi.advanceTimersByTime(999)
      expect(onImpression).not.toHaveBeenCalled()
      vi.advanceTimersByTime(1)
      expect(onImpression).toHaveBeenCalledTimes(1)
    })

    it("半分以上のまま割合が変わっても、数え直さない", () => {
      const { onImpression, tracker } = createTracker()

      tracker.setVisibleRatio(0.5)
      vi.advanceTimersByTime(600)
      tracker.setVisibleRatio(1)
      vi.advanceTimersByTime(400)

      expect(onImpression).toHaveBeenCalledTimes(1)
    })
  })

  describe("異常系", () => {
    it("画面の外にある間（半分未満）は、どれだけたっても呼ばない", () => {
      const { onImpression, tracker } = createTracker()

      tracker.setVisibleRatio(0)
      tracker.setVisibleRatio(0.49)
      vi.advanceTimersByTime(10_000)

      expect(onImpression).not.toHaveBeenCalled()
    })

    it("タブが隠れている間は数えず、表示に戻ってから 1 秒で呼ぶ", () => {
      const onImpression = vi.fn()
      const tracker = createViewImpressionTracker({ isPageVisible: false, onImpression })

      tracker.setVisibleRatio(1)
      vi.advanceTimersByTime(5000)
      expect(onImpression).not.toHaveBeenCalled()

      tracker.setPageVisible(true)
      vi.advanceTimersByTime(500)
      tracker.setPageVisible(false)
      vi.advanceTimersByTime(5000)
      expect(onImpression).not.toHaveBeenCalled()

      tracker.setPageVisible(true)
      vi.advanceTimersByTime(1000)
      expect(onImpression).toHaveBeenCalledTimes(1)
    })

    it("stop の後は、見えていても呼ばない", () => {
      const { onImpression, tracker } = createTracker()

      tracker.setVisibleRatio(1)
      vi.advanceTimersByTime(500)
      tracker.stop()
      tracker.setVisibleRatio(1)
      vi.advanceTimersByTime(5000)

      expect(onImpression).not.toHaveBeenCalled()
    })
  })
})
