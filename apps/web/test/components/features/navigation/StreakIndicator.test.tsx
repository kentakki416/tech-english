import { render, screen } from "@testing-library/react"

import { StreakIndicator } from "@/components/features/navigation/StreakIndicator"

describe("StreakIndicator", () => {
  describe("正常系", () => {
    it("日数と今日学習したかを 1 つの文で読み上げる", () => {
      render(<StreakIndicator current={12} hasStudiedToday />)

      expect(screen.getByText("連続学習 12 日。今日は学習済み")).toBeTruthy()
    })
  })

  describe("異常系", () => {
    it("まだ学習していない日は、0 日と今日がまだであることを読み上げる", () => {
      render(<StreakIndicator current={0} hasStudiedToday={false} />)

      expect(screen.getByText("連続学習 0 日。今日はまだ学習していません")).toBeTruthy()
    })
  })
})
