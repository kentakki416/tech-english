import { render, screen, within } from "@testing-library/react"

import { WeeklyPlanChart } from "@/components/features/learning-record/WeeklyPlanChart"
import type { WeeklyPlan } from "@/features/learning-record/weekly-plan"

const TODAY = "2026-12-09"

/**
 * 月・水・金に 10 分ずつの予定の、2026-12-07（月）〜 12-13（日）の週。月曜は届き、火曜はお休みの日に学び、今日（水曜）はまだ
 */
const PLAN: WeeklyPlan = {
  daily_minutes: 10,
  days: [
    { date: "2026-12-07", has_studied: true, is_planned: true, is_reached: true, study_minutes: 12 },
    { date: "2026-12-08", has_studied: true, is_planned: false, is_reached: false, study_minutes: 5 },
    { date: TODAY, has_studied: false, is_planned: true, is_reached: false, study_minutes: 0 },
    { date: "2026-12-10", has_studied: false, is_planned: false, is_reached: false, study_minutes: 0 },
    { date: "2026-12-11", has_studied: false, is_planned: true, is_reached: false, study_minutes: 0 },
    { date: "2026-12-12", has_studied: false, is_planned: false, is_reached: false, study_minutes: 0 },
    { date: "2026-12-13", has_studied: false, is_planned: false, is_reached: false, study_minutes: 0 },
  ],
}

describe("WeeklyPlanChart", () => {
  describe("正常系", () => {
    it("見出しの横に 1 日の目安と今週の目標の進みを出す", () => {
      render(<WeeklyPlanChart plan={PLAN} today={TODAY} weeklyGoal={{ progress: 17, target: 30, unit: "分" }} />)

      const section = screen.getByRole("region", { name: "今週の予定と実績" })
      expect(section.textContent).toContain("1 日の目安 10 分")
      expect(section.textContent).toContain("今週 17 / 30 分")
    })

    it("月曜から日曜の 7 日を、予定した日か・学んだ分・届いたかの読み上げの文で並べる", () => {
      render(<WeeklyPlanChart plan={PLAN} today={TODAY} weeklyGoal={null} />)

      const [days] = within(screen.getByRole("region", { name: "今週の予定と実績" })).getAllByRole("list")
      const items = within(days).getAllByRole("listitem")
      expect(items.map(item => item.querySelector(".sr-only")?.textContent)).toEqual([
        "12月7日（月）。予定した日。12 分学習し、目安の 10 分に届きました",
        "12月8日（火）。お休みの日。5 分学習",
        "12月9日（水）、今日。予定した日。まだ学習していません（目安 10 分）",
        "12月10日（木）。お休みの日",
        "12月11日（金）。予定した日（目安 10 分）",
        "12月12日（土）。お休みの日",
        "12月13日（日）。お休みの日",
      ])
    })
  })
})
