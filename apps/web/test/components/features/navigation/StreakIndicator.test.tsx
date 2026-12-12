import { render, screen } from "@testing-library/react"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"

describe("StreakIndicator", () => {
  describe("正常系", () => {
    it("日数と今日学習したかを 1 つの文で読み上げる", () => {
      render(<StreakIndicator current={12} hasStudiedToday />)

      expect(screen.getByText("連続学習 12 日。今日は学習済み")).toBeTruthy()
    })

    it("救済の残りも同じ文で読み上げる", () => {
      render(<StreakIndicator current={12} hasStudiedToday rescues={{ available: 1, max: 2 }} />)

      expect(screen.getByText("連続学習 12 日。今日は学習済み。救済は残り 1 つ")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("まだ学習していない日は、0 日と今日がまだであることを読み上げる", () => {
      render(<StreakIndicator current={0} hasStudiedToday={false} />)

      expect(screen.getByText("連続学習 0 日。今日はまだ学習していません")).toBeTruthy()
    })

    it("救済が 0 なら「残り 0 つ」と言わず、残っていないと読み上げる", () => {
      render(<StreakIndicator current={3} hasStudiedToday={false} rescues={{ available: 0, max: 2 }} />)

      expect(screen.getByText("連続学習 3 日。今日はまだ学習していません。救済は残っていません")).toBeTruthy()
    })

    it("救済の上限が 0 なら救済を読み上げない", () => {
      render(<StreakIndicator current={3} hasStudiedToday={false} rescues={{ available: 0, max: 0 }} />)

      expect(screen.getByText("連続学習 3 日。今日はまだ学習していません")).toBeTruthy()
    })
  })
})
