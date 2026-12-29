import { act, renderHook } from "@testing-library/react"

import { useQuestionNavigation } from "@/components/features/attempt/use-question-navigation"

const QUESTIONS = [{ id: 11 }, { id: 12 }, { id: 13 }]

/**
 * 設問 3 問の useQuestionNavigation を描く。isRunning は rerender で替えられる
 */
const renderNavigation = (initialIndex = 0) =>
  renderHook(({ isRunning }) => useQuestionNavigation({ initialIndex, isRunning, questions: QUESTIONS }), {
    initialProps: { isRunning: true },
  })

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe("useQuestionNavigation", () => {
  describe("正常系", () => {
    it("まだの設問に答えると、450ms 後に次のまだの設問へ送り、向きを forward にする", () => {
      const { result } = renderNavigation()

      act(() => result.current.advanceAfterAnswer(11, 2, {}))
      act(() => vi.advanceTimersByTime(449))
      expect(result.current.currentIndex).toBe(0)

      act(() => vi.advanceTimersByTime(1))
      expect(result.current.currentIndex).toBe(1)
      expect(result.current.advanceDirection).toBe("forward")
    })

    it("後ろにまだの設問が無ければ、前のまだの設問へ backward で送る", () => {
      const { result } = renderNavigation(2)

      act(() => result.current.advanceAfterAnswer(13, 0, { 12: 1 }))
      act(() => vi.advanceTimersByTime(450))

      expect(result.current.currentIndex).toBe(0)
      expect(result.current.advanceDirection).toBe("backward")
    })

    it("最後のまだの設問に答えると、送らずに isSubmitNudged を true にする", () => {
      const { result } = renderNavigation(1)

      act(() => result.current.advanceAfterAnswer(12, 3, { 11: 0, 13: 2 }))
      act(() => vi.advanceTimersByTime(450))

      expect(result.current.currentIndex).toBe(1)
      expect(result.current.isSubmitNudged).toBe(true)
    })

    it("自分で移ると、向きを null に戻す", () => {
      const { result } = renderNavigation()
      act(() => result.current.advanceAfterAnswer(11, 2, {}))
      act(() => vi.advanceTimersByTime(450))

      act(() => result.current.moveQuestion(0))

      expect(result.current.currentIndex).toBe(0)
      expect(result.current.advanceDirection).toBeNull()
    })

    it("送る待ちの間に同じ選択肢をもう一度選んでも、待ちを残し、最初に選んでから 450ms 後に送る", () => {
      const { result } = renderNavigation()

      act(() => result.current.advanceAfterAnswer(11, 0, {}))
      act(() => vi.advanceTimersByTime(200))
      act(() => result.current.advanceAfterAnswer(11, 0, { 11: 0 }))
      act(() => vi.advanceTimersByTime(250))

      expect(result.current.currentIndex).toBe(1)
      expect(result.current.advanceDirection).toBe("forward")
    })

    it("送る待ちの間に別の選択肢へ選び直すと、選び直してから 450ms 後に送る", () => {
      const { result } = renderNavigation()

      act(() => result.current.advanceAfterAnswer(11, 0, {}))
      act(() => vi.advanceTimersByTime(200))
      act(() => result.current.advanceAfterAnswer(11, 1, { 11: 0 }))
      act(() => vi.advanceTimersByTime(449))
      expect(result.current.currentIndex).toBe(0)

      act(() => vi.advanceTimersByTime(1))
      expect(result.current.currentIndex).toBe(1)
      expect(result.current.advanceDirection).toBe("forward")
    })
  })

  describe("異常系", () => {
    it("送った後に戻って選び直したときは送らない", () => {
      const { result } = renderNavigation()
      act(() => result.current.advanceAfterAnswer(11, 0, {}))
      act(() => vi.advanceTimersByTime(450))
      act(() => result.current.moveQuestion(0))

      act(() => result.current.advanceAfterAnswer(11, 1, { 11: 0 }))
      act(() => vi.advanceTimersByTime(450))

      expect(result.current.currentIndex).toBe(0)
      expect(result.current.advanceDirection).toBeNull()
    })

    it("送る待ちの間に別の設問へ移ると、送らない", () => {
      const { result } = renderNavigation()

      act(() => result.current.advanceAfterAnswer(11, 0, {}))
      act(() => vi.advanceTimersByTime(200))
      act(() => result.current.moveQuestion(2))
      act(() => vi.advanceTimersByTime(450))

      expect(result.current.currentIndex).toBe(2)
      expect(result.current.advanceDirection).toBeNull()
    })

    it("送る待ちの間に isRunning が false になると（一時停止など）、送らない", () => {
      const { rerender, result } = renderNavigation()

      act(() => result.current.advanceAfterAnswer(11, 0, {}))
      rerender({ isRunning: false })
      act(() => vi.advanceTimersByTime(450))

      expect(result.current.currentIndex).toBe(0)
    })

    it("範囲の外へは移らず、最初か最後の設問に収める", () => {
      const { result } = renderNavigation()

      act(() => result.current.moveQuestion(5))

      expect(result.current.currentIndex).toBe(2)
    })
  })
})
