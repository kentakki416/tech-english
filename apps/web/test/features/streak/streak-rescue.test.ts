import { buildRescueNoticeMessage, describeRecentDays, findRecentRescuedDates } from "@/features/streak/streak-rescue"

const buildDays = (flags: { has_studied?: boolean, is_rescued?: boolean }[]) =>
  flags.map((flag, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    has_studied: flag.has_studied ?? false,
    is_rescued: flag.is_rescued ?? false,
  }))

describe("findRecentRescuedDates", () => {
  describe("正常系", () => {
    it("今日より前の直近 2 日のうち救済の日を返す", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { has_studied: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-03"])
    })

    it("2 日続けて救済なら 2 日とも古い順に返す", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { is_rescued: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-02", "2026-12-03"])
    })
  })

  describe("異常系", () => {
    it("3 日以上前の救済の日は知らせない", () => {
      expect(findRecentRescuedDates(buildDays([{ is_rescued: true }, { has_studied: true }, { has_studied: true }, {}]))).toEqual([])
    })

    it("今日の行は見ない", () => {
      expect(findRecentRescuedDates(buildDays([{ has_studied: true }, { has_studied: true }, { has_studied: true }, { is_rescued: true }]))).toEqual([])
    })

    it("日が無ければ空", () => {
      expect(findRecentRescuedDates([])).toEqual([])
    })
  })
})

describe("buildRescueNoticeMessage", () => {
  describe("正常系", () => {
    it("救済の日が昨日なら「昨日は」", () => {
      const recentDays = buildDays([{ has_studied: true }, { is_rescued: true }, {}])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-02"] })).toBe("昨日はお休みにして、連続日数をつなぎました。救済は残り 1 つです")
    })

    it("2 日なら日数で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { is_rescued: true }, {}])
      expect(buildRescueNoticeMessage({ available: 0, recentDays, rescuedDates: ["2026-12-01", "2026-12-02"] })).toBe("学習しなかった 2 日をお休みにして、連続日数をつなぎました。救済は残り 0 つです")
    })

    it("おとといだけなら日付で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { has_studied: true }, {}])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-01"] })).toBe("12月1日（火）はお休みにして、連続日数をつなぎました。救済は残り 1 つです")
    })
  })
})

describe("describeRecentDays", () => {
  describe("正常系", () => {
    it("救済の日があれば数を添える", () => {
      expect(describeRecentDays(buildDays([{ has_studied: true }, { is_rescued: true }, { has_studied: true }]))).toBe("直近 3 日の学習（学習した日 2 日、救済でお休みにした日 1 日）")
    })
  })

  describe("異常系", () => {
    it("救済の日が無ければ学習した日だけ", () => {
      expect(describeRecentDays(buildDays([{ has_studied: true }, {}]))).toBe("直近 2 日の学習（学習した日 1 日）")
    })
  })
})
