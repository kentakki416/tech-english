import { buildRescueNoticeMessage, describeRecentDays, describeRescueRule, describeRescuesLeft, findRecentRescuedDates } from "@/features/streak/streak-rescue"

/**
 * 直近の日の並びを、12-01 から 1 日ずつ、flags の学習した・救済した印で作る
 */
const buildDays = (flags: { has_studied?: boolean, is_rescued?: boolean }[]) =>
  flags.map((flag, index) => ({
    date: `2026-12-${String(index + 1).padStart(2, "0")}`,
    has_studied: flag.has_studied ?? false,
    is_rescued: flag.is_rescued ?? false,
  }))

/**
 * 直近の日の並び（buildDays）と救済の上限（rescuesMax）だけを持つ連続日数を作る
 */
const buildStreak = (flags: { has_studied?: boolean, is_rescued?: boolean }[], rescuesMax = 2) => ({
  recent_days: buildDays(flags),
  rescues_max: rescuesMax,
})

describe("findRecentRescuedDates", () => {
  describe("正常系", () => {
    it("今日より前の直近 2 日のうち救済の日を返す", () => {
      expect(findRecentRescuedDates(buildStreak([{ has_studied: true }, { has_studied: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-03"])
    })

    it("2 日続けて救済なら 2 日とも古い順に返す", () => {
      expect(findRecentRescuedDates(buildStreak([{ has_studied: true }, { is_rescued: true }, { is_rescued: true }, {}]))).toEqual(["2026-12-02", "2026-12-03"])
    })
  })

  describe("異常系", () => {
    it("3 日以上前の救済の日は知らせない", () => {
      expect(findRecentRescuedDates(buildStreak([{ is_rescued: true }, { has_studied: true }, { has_studied: true }, {}]))).toEqual([])
    })

    it("今日の行は見ない", () => {
      expect(findRecentRescuedDates(buildStreak([{ has_studied: true }, { has_studied: true }, { has_studied: true }, { is_rescued: true }]))).toEqual([])
    })

    it("日が無ければ空", () => {
      expect(findRecentRescuedDates({ recent_days: [], rescues_max: 2 })).toEqual([])
    })

    it("救済の上限が 1 なら昨日だけを見る", () => {
      expect(findRecentRescuedDates(buildStreak([{ has_studied: true }, { is_rescued: true }, { is_rescued: true }, {}], 1))).toEqual(["2026-12-03"])
    })

    it("救済の上限が 0 なら知らせない", () => {
      expect(findRecentRescuedDates(buildStreak([{ has_studied: true }, { is_rescued: true }, {}], 0))).toEqual([])
    })
  })
})

describe("buildRescueNoticeMessage", () => {
  describe("正常系", () => {
    it("今日学んだ後で、救済の日が昨日なら「昨日は…つなぎました」", () => {
      const recentDays = buildDays([{ has_studied: true }, { is_rescued: true }, { has_studied: true }])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-02"] })).toBe("昨日はお休みにして、連続日数をつなぎました。救済は残り 1\u00a0つです")
    })

    it("今日学んだ後で 2 日なら日数で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { is_rescued: true }, { has_studied: true }])
      expect(buildRescueNoticeMessage({ available: 0, recentDays, rescuedDates: ["2026-12-01", "2026-12-02"] })).toBe("学習しなかった 2 日をお休みにして、連続日数をつなぎました。救済はありません")
    })

    it("今日学んだ後で、おとといだけなら日付で言う", () => {
      const recentDays = buildDays([{ is_rescued: true }, { has_studied: true }, { has_studied: true }])
      expect(buildRescueNoticeMessage({ available: 1, recentDays, rescuedDates: ["2026-12-01"] })).toBe("12月1日（火）はお休みにして、連続日数をつなぎました。救済は残り 1\u00a0つです")
    })
  })

  describe("異常系", () => {
    it("今日まだ学んでいなければ、救済は見込みなので「今日学ぶと…つながります」と言う", () => {
      const recentDays = buildDays([{ has_studied: true }, { is_rescued: true }, {}])
      expect(buildRescueNoticeMessage({ available: 0, recentDays, rescuedDates: ["2026-12-02"] })).toBe("昨日は救済でお休みにします。今日学ぶと、連続日数がつながります。救済はありません")
    })

    it("今日まだでも、昨日学んでいれば（おとといの救済は使用済み）「…つなぎました」と言う", () => {
      const recentDays = buildDays([{ has_studied: true }, { is_rescued: true }, { has_studied: true }, {}])
      expect(buildRescueNoticeMessage({ available: 0, recentDays, rescuedDates: ["2026-12-02"] })).toBe("12月2日（水）はお休みにして、連続日数をつなぎました。救済はありません")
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

describe("describeRescuesLeft", () => {
  describe("正常系", () => {
    it("1 つ以上なら残りの数を言い、数と「つ」の間では折らない", () => {
      expect(describeRescuesLeft(2)).toBe("救済は残り 2\u00a0つです")
    })
  })

  describe("異常系", () => {
    it("0 なら「残り 0 つ」と言わず、救済が無いと言う", () => {
      expect(describeRescuesLeft(0)).toBe("救済はありません")
    })
  })
})

describe("describeRescueRule", () => {
  describe("正常系", () => {
    it("自動でお休みにすること・増える間隔（api の値）と週のミッションの達成・持てる数（api の値）を言う", () => {
      expect(describeRescueRule({ earnIntervalDays: 5, max: 3 })).toBe("救済は、学習しなかった日を自動でお休みにして、連続日数を切らさないしくみです。連続 5 日ごとに 1 つ、週のミッションを達成した週にも 1 つ増え、3 つまで持てます")
    })
  })
})
