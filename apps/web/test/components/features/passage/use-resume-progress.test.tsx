import { renderHook } from "@testing-library/react"

import { useResumeProgress } from "@/components/features/passage/use-resume-progress"
import { ATTEMPT_PROGRESS_KEY_PREFIX } from "@/features/attempt/attempt-progress"

const HOUR_MS = 60 * 60 * 1000

const ATTEMPT = {
  attemptId: 159,
  expiresAt: "2026-12-05T03:00:00.000Z",
  serverNow: "2026-12-04T04:00:00.000Z",
  timeLimitSeconds: 360,
}

describe("useResumeProgress", () => {
  afterEach(() => {
    localStorage.clear()
  })

  describe("正常系", () => {
    it("残り時間と回答数は端末の途中経過から、期限までの時間はサーバーの時刻から出す", () => {
      localStorage.setItem(`${ATTEMPT_PROGRESS_KEY_PREFIX}159`, JSON.stringify({
        answers: { 239: 0, 240: 1 },
        elapsedSeconds: 108,
        translatedBlockIndexes: [],
        version: 1,
        wordLookups: [],
      }))

      const { result } = renderHook(() => useResumeProgress(ATTEMPT))

      expect(result.current).toEqual({ answeredCount: 2, expiryRemainingMs: 23 * HOUR_MS, isClient: true, remainingSeconds: 252 })
    })
  })

  describe("異常系", () => {
    it("端末に途中経過が無い（別の端末で始めた挑戦）ときは、経過 0・回答 0 として出す", () => {
      const { result } = renderHook(() => useResumeProgress(ATTEMPT))

      expect(result.current).toEqual({ answeredCount: 0, expiryRemainingMs: 23 * HOUR_MS, isClient: true, remainingSeconds: 360 })
    })
  })
})
