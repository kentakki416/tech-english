import { fireEvent, render, screen } from "@testing-library/react"

import type { GetUserCalendarResponse, GetUserHistoryResponse } from "@repo/api-schema"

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
  grammar_section_count: 0,
  grammar_test_count: 0,
  is_planned: false,
  level: 0,
  question_count: 0,
  remembered_count: 0,
  study_seconds: 0,
  ...overrides,
})

/**
 * 2026-12-07（月）〜 12-09（水）のカレンダー。月曜は予定した日。今日（水曜）は学習していないので、選んだ日の学習は取りに行かない
 */
const CALENDAR: GetUserCalendarResponse = {
  days: [buildDay("2026-12-07", { is_planned: true }), buildDay("2026-12-08"), buildDay("2026-12-09")],
  from: "2026-12-07",
  to: "2026-12-09",
  today: "2026-12-09",
}

/**
 * 今日（12-09）に文法だけを学んだカレンダー（節 1 つ・5 分）
 */
const GRAMMAR_ONLY_CALENDAR: GetUserCalendarResponse = {
  ...CALENDAR,
  days: [buildDay("2026-12-07"), buildDay("2026-12-08"), buildDay("2026-12-09", { grammar_section_count: 1, level: 1, study_seconds: 300 })],
}

/**
 * 12-09 の学習履歴（文法の節を 2 問答えて完了）
 */
const GRAMMAR_ONLY_HISTORY: GetUserHistoryResponse = {
  days: [
    {
      date: "2026-12-09",
      entries: [
        {
          answer_count: 2,
          correct_answer_count: 1,
          is_completed: true,
          kind: "grammar_section",
          section_key: "passive-voice.basics",
          study_seconds: 300,
          time: "20:45",
          title: "受動態の基本",
        },
      ],
      study_seconds: 300,
    },
  ],
  next_cursor: null,
}

/**
 * 2026-10-26（月）〜 12-09（水）のカレンダー。11 月と 12 月の 1 日の列に月の見出しが付く。12-08 だけ読解を 1 問解いた
 */
const TWO_MONTH_CALENDAR: GetUserCalendarResponse = {
  days: Array.from({ length: 45 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 9, 26 + index)).toISOString().slice(0, 10)
    return date === "2026-12-08" ? buildDay(date, { attempt_count: 1, level: 2, study_seconds: 600 }) : buildDay(date)
  }),
  from: "2026-10-26",
  to: "2026-12-09",
  today: "2026-12-09",
}

/**
 * from から today までの学習していない日のカレンダー（年表示で受け取る 1 年分の形）
 */
const buildYearCalendar = (from: string, today: string): GetUserCalendarResponse => {
  const days: CalendarDay[] = []
  for (let time = Date.parse(`${from}T00:00:00Z`); time <= Date.parse(`${today}T00:00:00Z`); time += 24 * 60 * 60 * 1000) {
    days.push(buildDay(new Date(time).toISOString().slice(0, 10)))
  }
  return { days, from, to: today, today }
}

describe("StudyCalendar", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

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

    it("文法だけ学んだ日は、マスの読み上げに文法と時間が入り、選んだ日に文法の行を出す", async () => {
      const fetchMock = vi.fn(async (_input: string) => Response.json(GRAMMAR_ONLY_HISTORY))
      vi.stubGlobal("fetch", fetchMock)

      render(<StudyCalendar initialCalendar={GRAMMAR_ONLY_CALENDAR} />)

      expect(screen.getByRole("button", { name: "12月9日（水） 文法 1 節、5 分" })).toBeTruthy()
      expect(await screen.findByRole("link", { name: /受動態の基本/ })).toBeTruthy()
      expect(screen.queryByText("この日の学習はありません。")).toBeNull()
      expect(fetchMock).toHaveBeenCalledWith("/api/user/history?date=2026-12-09", expect.anything())
    })

    it("学習していない日は、選んだ日の学習を取りに行かずに「この日の学習はありません」と出す", () => {
      const fetchMock = vi.fn()
      vi.stubGlobal("fetch", fetchMock)

      render(<StudyCalendar initialCalendar={CALENDAR} />)

      expect(screen.getByText("この日の学習はありません。")).toBeTruthy()
      expect(fetchMock).not.toHaveBeenCalled()
    })

    it("最初は今月の表示で出す", () => {
      render(<StudyCalendar initialCalendar={CALENDAR} />)

      expect(screen.getByRole("button", { name: "今月" }).getAttribute("aria-pressed")).toBe("true")
      expect(screen.getByRole("button", { name: "1 年" }).getAttribute("aria-pressed")).toBe("false")
    })

    it("1 年の表示では日のマスを押す部品にせず、表の要約の 1 文を月の見出しより前で読み上げる", () => {
      render(<StudyCalendar initialCalendar={TWO_MONTH_CALENDAR} />)

      fireEvent.click(screen.getByRole("button", { name: "1 年" }))

      const summary = screen.getByText("過去 1 年で 1 日学習")
      const firstHeading = screen.getByRole("button", { name: "11月を開く" })
      expect(summary.compareDocumentPosition(firstHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(screen.queryByRole("button", { name: /12月8日/ })).toBeNull()
    })

    it("1 年の表示の先頭の列は、続く 3 列に 1 日の列が無いときだけ月の見出しを付ける", () => {
      /**
       * 2026-03-03 からなら、4 月 1 日は 5 列目なので先頭の列に 3 月の見出しが付く。03-10 からなら 4 列目なので付けない
       */
      const { unmount } = render(<StudyCalendar initialCalendar={buildYearCalendar("2026-03-03", "2027-03-02")} />)
      fireEvent.click(screen.getByRole("button", { name: "1 年" }))
      expect(screen.getByRole("button", { name: "2026年3月を開く" })).toBeTruthy()
      unmount()

      render(<StudyCalendar initialCalendar={buildYearCalendar("2026-03-10", "2027-03-09")} />)
      fireEvent.click(screen.getByRole("button", { name: "1 年" }))
      expect(screen.queryByRole("button", { name: "2026年3月を開く" })).toBeNull()
      expect(screen.getByRole("button", { name: "2026年4月を開く" })).toBeTruthy()
    })

    it("1 年の表示の月の見出しを押すと、その月を今月の表示で開き、その月の最初のマスへフォーカスを移す", () => {
      render(<StudyCalendar initialCalendar={TWO_MONTH_CALENDAR} />)
      fireEvent.click(screen.getByRole("button", { name: "1 年" }))

      fireEvent.click(screen.getByRole("button", { name: "11月を開く" }))

      expect(screen.getByRole("button", { name: "今月" }).getAttribute("aria-pressed")).toBe("true")
      expect(screen.getByText("11月")).toBeTruthy()
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "11月1日（日）" }))
    })

    it("年表示のデータより前の月の見出しを押すと、その月を 1 回だけ取得しながら開き、最初のマスへフォーカスを移す", () => {
      /**
       * 取得の途中のまま確かめるので、応答を返さない
       */
      const fetchMock = vi.fn(async (_input: string) => new Promise<Response>(() => undefined))
      vi.stubGlobal("fetch", fetchMock)
      render(<StudyCalendar initialCalendar={buildYearCalendar("2026-03-03", "2027-03-02")} />)
      fireEvent.click(screen.getByRole("button", { name: "1 年" }))

      fireEvent.click(screen.getByRole("button", { name: "2026年3月を開く" }))

      expect(screen.getByText("2026年3月")).toBeTruthy()
      expect(fetchMock).toHaveBeenCalledTimes(1)
      expect(fetchMock).toHaveBeenCalledWith("/api/user/calendar?from=2026-03-01&to=2026-03-31")
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "3月1日（日）" }))
    })
  })
})
