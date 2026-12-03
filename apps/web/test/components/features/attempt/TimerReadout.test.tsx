import { render, screen } from "@testing-library/react"

import { determineTimerPhase, TimerReadout } from "@/components/features/attempt/TimerReadout"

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

describe("TimerReadout", () => {
  describe("正常系", () => {
    it("残りが 20% より多いときは「残り」と残り時間を出し、何も知らせない", () => {
      render(<TimerReadout isPending={false} remainingSeconds={300} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("残り5:00")
      expect(screen.getByRole("status").textContent).toBe("")
    })

    it("残りが 20% 以下になったら、色のほかに「残りわずか」の文字と読み上げでも伝える", () => {
      render(<TimerReadout isPending={false} remainingSeconds={39} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("残りわずか0:39")
      expect(screen.getByRole("status").textContent).toBe("残り時間がわずかです")
    })

    it("制限時間を過ぎたら「超過」と過ぎた時間を出す", () => {
      render(<TimerReadout isPending={false} remainingSeconds={-5} timeLimitSeconds={360} />)

      expect(screen.getByRole("timer").textContent).toBe("超過+0:05")
      expect(screen.getByRole("status").textContent).toBe("")
    })
  })
})
