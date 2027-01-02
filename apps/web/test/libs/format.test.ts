import {
  formatMonthSlashDay,
  formatAccuracyPercent,
  formatClockTime,
  formatChoiceLetter,
  formatDateHeading,
  formatDateTimeInTimeZone,
  formatDayLabel,
  formatIsoDateInTimeZone,
  formatMonthDayInTimeZone,
  formatScrollRegionLabel,
  formatSeconds,
  formatStudyDaySummary,
  formatStudyMinutes,
  formatStudyTime,
} from "@/libs/format"

describe("formatSeconds", () => {
  describe("正常系", () => {
    it.each([
      [0, "0:00"],
      [9, "0:09"],
      [59, "0:59"],
      [60, "1:00"],
      [605, "10:05"],
      [-1, "-0:01"],
      [-75, "-1:15"],
    ])("%d 秒は %s", (seconds, expected) => {
      expect(formatSeconds(seconds)).toBe(expected)
    })
  })
})

describe("formatStudyMinutes", () => {
  describe("正常系", () => {
    it.each([
      [0, "0 分"],
      [1, "1 分未満"],
      [59, "1 分未満"],
      [60, "1 分"],
      [119, "1 分"],
      [720, "12 分"],
    ])("%d 秒は %s", (seconds, expected) => {
      expect(formatStudyMinutes(seconds)).toBe(expected)
    })
  })
})

describe("formatStudyDaySummary", () => {
  /**
   * 学習していない 1 日。overrides で差し替える
   */
  const buildDay = (overrides: Partial<Parameters<typeof formatStudyDaySummary>[0]> = {}) => ({
    attempt_count: 0,
    card_count: 0,
    grammar_section_count: 0,
    grammar_test_count: 0,
    study_seconds: 0,
    ...overrides,
  })

  describe("正常系", () => {
    it("読解・単語・文法の節・章末テストと時間を読点でつなぐ", () => {
      expect(formatStudyDaySummary(buildDay({ attempt_count: 1, card_count: 12, grammar_section_count: 2, grammar_test_count: 1, study_seconds: 420 })))
        .toBe("読解 1 問、単語 12 枚、文法 2 節、章末テスト 1 回、7 分")
    })

    it("0 の項目は出さない", () => {
      expect(formatStudyDaySummary(buildDay({ card_count: 3, study_seconds: 120 }))).toBe("単語 3 枚、2 分")
    })

    it("文法だけの日も、節の数と時間を出す", () => {
      expect(formatStudyDaySummary(buildDay({ grammar_section_count: 1, study_seconds: 300 }))).toBe("文法 1 節、5 分")
    })

    it("学習した日の秒数が 0 でも 0 分にせず 1 分未満と出す", () => {
      expect(formatStudyDaySummary(buildDay({ card_count: 2 }))).toBe("単語 2 枚、1 分未満")
    })

    it("学習していない日は空文字", () => {
      expect(formatStudyDaySummary(buildDay())).toBe("")
    })
  })
})

describe("formatStudyTime", () => {
  describe("正常系", () => {
    it.each([
      [0, "0 分"],
      [30, "1 分未満"],
      [60, "1 分"],
      [3599, "59 分"],
      [3600, "1 時間"],
      [3659, "1 時間"],
      [3660, "1 時間 1 分"],
      [33_120, "9 時間 12 分"],
    ])("%d 秒は %s", (seconds, expected) => {
      expect(formatStudyTime(seconds)).toBe(expected)
    })
  })
})

describe("formatDayLabel", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe("正常系", () => {
    it("月日と曜日にする", () => {
      expect(formatDayLabel("2026-10-10")).toBe("10月10日（土）")
    })

    it("端末のタイムゾーンが UTC より遅れていても、前の日にならない", () => {
      vi.stubEnv("TZ", "America/Los_Angeles")
      expect(formatDayLabel("2027-01-01")).toBe("1月1日（金）")
    })
  })
})

describe("formatDateHeading", () => {
  describe("正常系", () => {
    it("年と月日と曜日にする", () => {
      expect(formatDateHeading("2026-10-10")).toBe("2026年10月10日（土）")
    })
  })
})

describe("formatChoiceLetter", () => {
  describe("正常系", () => {
    it("0 番目から A、B、C、D", () => {
      expect([0, 1, 2, 3].map(formatChoiceLetter)).toEqual(["A", "B", "C", "D"])
    })
  })
})

describe("formatMonthDayInTimeZone", () => {
  describe("正常系", () => {
    it("利用者のタイムゾーンの日付にする（UTC では前の日でも、東京では次の日）", () => {
      expect(formatMonthDayInTimeZone("2026-12-02T16:30:00.000Z", "Asia/Tokyo")).toBe("12月3日")
      expect(formatMonthDayInTimeZone("2026-12-02T16:30:00.000Z", "UTC")).toBe("12月2日")
    })
  })
})

describe("formatIsoDateInTimeZone", () => {
  describe("正常系", () => {
    it("利用者のタイムゾーンの日付を、月と日を 2 桁にした `YYYY-MM-DD` にする（UTC では前の日でも、東京では次の日）", () => {
      expect(formatIsoDateInTimeZone("2027-01-01T14:59:59.000Z", "Asia/Tokyo")).toBe("2027-01-01")
      expect(formatIsoDateInTimeZone("2027-01-01T15:00:00.000Z", "Asia/Tokyo")).toBe("2027-01-02")
      expect(formatIsoDateInTimeZone("2027-01-01T15:00:00.000Z", "UTC")).toBe("2027-01-01")
    })
  })
})

describe("formatDateTimeInTimeZone", () => {
  describe("正常系", () => {
    it("利用者のタイムゾーンの日時にする（UTC では前の日でも、東京では次の日）", () => {
      expect(formatDateTimeInTimeZone("2027-01-31T14:59:59.000Z", "Asia/Tokyo")).toBe("2027年1月31日 23:59")
      expect(formatDateTimeInTimeZone("2027-01-31T15:00:00.000Z", "Asia/Tokyo")).toBe("2027年2月1日 00:00")
      expect(formatDateTimeInTimeZone("2027-01-31T15:00:00.000Z", "UTC")).toBe("2027年1月31日 15:00")
    })

    it("1 桁の時は 2 桁にする", () => {
      expect(formatDateTimeInTimeZone("2027-01-31T00:05:00.000Z", "Asia/Tokyo")).toBe("2027年1月31日 09:05")
    })
  })
})

describe("formatMonthSlashDay", () => {
  describe("正常系", () => {
    it("月と日を / でつなぎ、0 で埋めない", () => {
      expect(formatMonthSlashDay("2026-12-16")).toBe("12/16")
      expect(formatMonthSlashDay("2027-01-05")).toBe("1/5")
    })
  })
})

describe("formatAccuracyPercent", () => {
  describe("正常系", () => {
    it("正答率に % を付ける", () => {
      expect(formatAccuracyPercent(83)).toBe("83%")
      expect(formatAccuracyPercent(0)).toBe("0%")
    })
  })

  describe("異常系", () => {
    it("設問が無く正答率が null なら —", () => {
      expect(formatAccuracyPercent(null)).toBe("—")
    })
  })
})

describe("formatClockTime", () => {
  describe("正常系", () => {
    it("端末の時刻を 24 時制で、時・分・秒を 2 桁にしてつなぐ", () => {
      expect(formatClockTime(new Date(2026, 11, 13, 19, 19, 54))).toBe("19:19:54")
      expect(formatClockTime(new Date(2026, 11, 13, 9, 5, 7))).toBe("09:05:07")
      expect(formatClockTime(new Date(2026, 11, 13, 0, 0, 0))).toBe("00:00:00")
    })
  })
})

describe("formatScrollRegionLabel", () => {
  describe("正常系", () => {
    it("種類と、見分けるための語を・でつないだ名前にする。語の前後の空白は除く", () => {
      expect(formatScrollRegionLabel("表", ["送る情報", "送り先", "目的"])).toBe("表：送る情報・送り先・目的")
      expect(formatScrollRegionLabel("コード", [" コミットメッセージ "])).toBe("コード：コミットメッセージ")
    })
  })

  describe("異常系", () => {
    it("空の語は飛ばし、語が無ければ種類だけにする", () => {
      expect(formatScrollRegionLabel("表", ["", "能動態", " "])).toBe("表：能動態")
      expect(formatScrollRegionLabel("コード", [])).toBe("コード")
      expect(formatScrollRegionLabel("表", ["", " "])).toBe("表")
    })
  })
})
