import { render, screen } from "@testing-library/react"

import type { GetUserCalendarResponse } from "@repo/api-schema"

import { StudyCalendar } from "@/components/features/learning-record/StudyCalendar"

type CalendarDay = GetUserCalendarResponse["days"][number]

/**
 * 学習していない 1 日。overrides で差し替える
 */
const buildDay = (date: string, overrides: Partial<CalendarDay> = {}): CalendarDay => ({
  attempt_count: 0,
  card_count: 0,
  correct_count: 0,
  date,
  is_planned: false,
  level: 0,
  question_count: 0,
  remembered_count: 0,
  study_seconds: 0,
  ...overrides,
})

/**
 * 2026-12-07（月）〜 12-09（水）のカレンダー。月曜は予定した日。今日（水曜）に挑戦が無いので、選んだ日の挑戦は取りに行かない
 */
const CALENDAR: GetUserCalendarResponse = {
  days: [buildDay("2026-12-07", { is_planned: true }), buildDay("2026-12-08"), buildDay("2026-12-09")],
  from: "2026-12-07",
  to: "2026-12-09",
  today: "2026-12-09",
}

describe("StudyCalendar", () => {
  describe("正常系", () => {
    it("予定した日のマスは、読み上げの名前に予定した日と入れる", () => {
      render(<StudyCalendar hasStudyPlan initialCalendar={CALENDAR} />)

      expect(screen.getByRole("button", { name: "12月7日（月）、予定した日" })).toBeTruthy()
      expect(screen.getByRole("button", { name: "12月8日（火）" })).toBeTruthy()
    })

    it("予定があれば凡例に予定した日の枠を出し、無ければ出さない", () => {
      const { rerender } = render(<StudyCalendar hasStudyPlan initialCalendar={CALENDAR} />)
      expect(screen.getByText("予定した日")).toBeTruthy()

      rerender(<StudyCalendar hasStudyPlan={false} initialCalendar={CALENDAR} />)
      expect(screen.queryByText("予定した日")).toBeNull()
    })
  })
})
