import { render, screen } from "@testing-library/react"

import { StreakPanel } from "@/components/features/learning-record/StreakPanel"

/**
 * 連続 3 日（昨日は救済の日）で、救済の残り（available）と上限（max）を差し替えて描く
 */
const renderPanel = ({ available, max }: { available: number, max: number }) => render(
  <StreakPanel
    isEmpty={false}
    streak={{
      current: 3,
      longest: 9,
      milestones: [],
      recent_days: [
        { date: "2026-12-10", has_studied: true, is_rescued: false },
        { date: "2026-12-11", has_studied: false, is_rescued: true },
        { date: "2026-12-12", has_studied: true, is_rescued: false },
      ],
      rescue_earn_interval_days: 7,
      rescues_available: available,
      rescues_max: max,
    }}
  />,
)

describe("StreakPanel", () => {
  describe("正常系", () => {
    it("救済の残りを、ナビの読み上げと同じ言い方で出す", () => {
      renderPanel({ available: 1, max: 2 })

      expect(screen.getByText("救済は残り 1 つです")).toBeTruthy()
    })

    it("救済のしくみの説明を、開かなくても読める形で出す", () => {
      renderPanel({ available: 1, max: 2 })

      expect(screen.getByText(/自動でお休みにして/).textContent).toContain("連続 7 日ごとに 1 つ、週のミッションを達成した週にも 1 つ増え、2 つまで持てます")
    })
  })

  describe("異常系", () => {
    it("救済が 0 なら「残り 0 つ」と言わず、救済が無いと言う", () => {
      renderPanel({ available: 0, max: 2 })

      expect(screen.getByText("救済はありません")).toBeTruthy()
      expect(screen.queryByText(/残り 0 つ/)).toBeNull()
    })

    it("救済の上限が 0 なら、救済の残りと説明を出さない", () => {
      renderPanel({ available: 0, max: 0 })

      expect(screen.queryByText("救済はありません")).toBeNull()
      expect(screen.queryByText(/自動でお休みにして/)).toBeNull()
    })
  })
})
