import { determineTimerPhase } from "@/components/features/attempt/timer-phase"

describe("determineTimerPhase", () => {
  describe("正常系", () => {
    it.each([
      { expected: "normal", remainingSeconds: 73 },
      { expected: "warning", remainingSeconds: 72 },
      { expected: "warning", remainingSeconds: 0 },
      { expected: "overtime", remainingSeconds: -1 },
    ])("制限時間 360 秒で残り $remainingSeconds 秒なら $expected", ({ expected, remainingSeconds }) => {
      expect(determineTimerPhase(remainingSeconds, 360)).toBe(expected)
    })
  })
})
