import {
  buildForecastTimeline,
  buildXpTrendBars,
  describeForecastTarget,
  describePathReachFigure,
  describeReadingMasteryCaptions,
  hasAnyXp,
  listForecastHeadlinePhrases,
  listForecastUnitsToShow,
  type PathForecast,
  type XpWeek,
} from "@/features/learning-record/learning-progress"

const TODAY = "2026-12-13"

/**
 * ユニット 2〜5 が 12/16 から 4 日おきに終わる見通し。overrides で目標日などを変える
 */
const buildForecast = (overrides: Partial<PathForecast> = {}): PathForecast => ({
  daily_minutes: 15,
  locked_unit_count: 0,
  target_date: null,
  target_unit_number: null,
  units: [2, 3, 4, 5].map((unitNumber, index) => ({
    completion_date: `2026-12-${16 + index * 4}`,
    title: `章 ${unitNumber}`,
    unit_number: unitNumber,
  })),
  ...overrides,
})

describe("listForecastUnitsToShow", () => {
  describe("正常系", () => {
    it("目標日が無ければ、先頭から 3 つ", () => {
      expect(listForecastUnitsToShow(buildForecast()).map(unit => unit.unit_number)).toEqual([2, 3, 4])
    })

    it("目標日までに終わるユニットがあれば、その次のユニットまで", () => {
      expect(listForecastUnitsToShow(buildForecast({ target_unit_number: 4 })).map(unit => unit.unit_number)).toEqual([2, 3, 4, 5])
    })
  })

  describe("境界値", () => {
    it("6 つより多くは出さない", () => {
      expect(listForecastUnitsToShow(buildForecast({
        target_unit_number: 9,
        units: [2, 3, 4, 5, 6, 7, 8, 9].map(unitNumber => ({ completion_date: "2026-12-20", title: "", unit_number: unitNumber })),
      }))).toHaveLength(6)
    })
  })
})

describe("listForecastHeadlinePhrases", () => {
  describe("正常系", () => {
    it("目標日までに終わるユニットがあれば、予定どおりに学んだときのそのユニットの見込みの日を文節ごとに", () => {
      expect(listForecastHeadlinePhrases(buildForecast({ target_date: "2026-12-25", target_unit_number: 4 })))
        .toEqual(["予定どおりに学ぶと", "ユニット 4 は", "12/24 ごろ"])
    })

    it("無ければ、次に終わるユニットの見込みの日", () => {
      expect(listForecastHeadlinePhrases(buildForecast()).join(" ")).toBe("予定どおりに学ぶと ユニット 2 は 12/16 ごろ")
    })
  })

  describe("異常系", () => {
    it("見通すユニットが無く鍵のユニットが残っていれば、Pro で進めること", () => {
      expect(listForecastHeadlinePhrases(buildForecast({ locked_unit_count: 2, units: [] })).join(" ")).toBe("残りのユニットは Pro のプランで 進めます")
    })

    it("見通すユニットが無く鍵も無ければ、パスを終えたこと", () => {
      expect(listForecastHeadlinePhrases(buildForecast({ units: [] })).join(" ")).toBe("パスのユニットを すべて終えました")
    })
  })
})

describe("describeForecastTarget", () => {
  describe("正常系", () => {
    it("目標日までに終わるユニットがあれば、その番号", () => {
      expect(describeForecastTarget(buildForecast({ target_date: "2026-12-25", target_unit_number: 4 }), TODAY))
        .toBe("目標日 12/25 までに、ユニット 4 まで終えられる見込みです。")
    })

    it("無ければ、次のユニットが間に合わないこと", () => {
      expect(describeForecastTarget(buildForecast({ target_date: "2026-12-15" }), TODAY)).toBe("目標日 12/15 までには、ユニット 2 を終えられない見込みです。")
    })

    it("目標日が無ければ、目標日を決める案内", () => {
      expect(describeForecastTarget(buildForecast(), TODAY)).toBe("目標日を決めると、目標日までにどのユニットまで進むかが出ます。")
    })
  })

  describe("境界値", () => {
    it("目標日が今日なら過ぎていない、昨日なら過ぎている", () => {
      expect(describeForecastTarget(buildForecast({ target_date: TODAY }), TODAY)).toBe("目標日 12/13 までには、ユニット 2 を終えられない見込みです。")
      expect(describeForecastTarget(buildForecast({ target_date: "2026-12-12" }), TODAY)).toBe("目標日（12/12）を過ぎています。")
    })
  })

  describe("異常系", () => {
    it("見通すユニットが無ければ null", () => {
      expect(describeForecastTarget(buildForecast({ target_date: "2026-12-25", units: [] }), TODAY)).toBeNull()
    })
  })
})

describe("buildForecastTimeline", () => {
  describe("正常系", () => {
    it("今日を左端、目標日を右端にして、ユニットが終わる日と目標日の位置を求める", () => {
      expect(buildForecastTimeline(buildForecast({ target_date: "2026-12-25", target_unit_number: 3 }), TODAY)).toEqual({
        endDate: "2026-12-25",
        markers: [
          { percent: (3 / 12) * 100, unitNumber: 2 },
          { percent: (7 / 12) * 100, unitNumber: 3 },
          { percent: (11 / 12) * 100, unitNumber: 4 },
        ],
        targetPercent: 100,
      })
    })

    it("目標日が無ければ、出す最後のユニットの日を右端にする", () => {
      expect(buildForecastTimeline(buildForecast(), TODAY)).toMatchObject({ endDate: "2026-12-24", targetPercent: null })
    })
  })

  describe("境界値", () => {
    it("目標日が最後のユニットより前なら右端はユニットの日、目標日が今日なら目標日の線を引かない", () => {
      expect(buildForecastTimeline(buildForecast({ target_date: "2026-12-18", target_unit_number: 2 }), TODAY))
        .toMatchObject({ endDate: "2026-12-20", targetPercent: (5 / 7) * 100 })
      expect(buildForecastTimeline(buildForecast({ target_date: TODAY }), TODAY)).toMatchObject({ endDate: "2026-12-24", targetPercent: null })
    })
  })

  describe("異常系", () => {
    it("見通すユニットが無ければ null", () => {
      expect(buildForecastTimeline(buildForecast({ units: [] }), TODAY)).toBeNull()
    })
  })
})

/**
 * 2026-09-21（月）から始まる週を、xpList の数だけ古い順に作る。xpList で週ごとの XP を渡す
 */
const buildWeeks = (xpList: number[]): XpWeek[] => xpList.map((xp, index) => {
  const start = new Date(Date.UTC(2026, 8, 21 + index * 7)).toISOString().slice(0, 10)
  const end = new Date(Date.UTC(2026, 8, 27 + index * 7)).toISOString().slice(0, 10)
  return { end, start, xp }
})

describe("buildXpTrendBars", () => {
  describe("正常系", () => {
    it("一番多い週を 100% にし、最後の週を今週、4 週おきに週の始まりの日を添える", () => {
      const bars = buildXpTrendBars(buildWeeks([20, 0, 10, 0, 40, 0, 0, 0, 5, 0, 0, 80]))

      expect(bars.map(bar => bar.heightPercent)).toEqual([25, 0, 12.5, 0, 50, 0, 0, 0, 6.25, 0, 0, 100])
      expect(bars.map(bar => bar.label)).toEqual(["9/21", null, null, null, "10/19", null, null, null, "11/16", null, null, "今週"])
      expect(bars.map(bar => bar.isThisWeek)).toEqual([...Array.from({ length: 11 }, () => false), true])
      expect(bars[0].description).toBe("9月21日（月）からの週 20 XP")
      expect(bars[11].description).toBe("12月7日（月）からの週（今週） 80 XP")
    })
  })

  describe("境界値", () => {
    it("XP のある週は、少なくても 4% の高さにする", () => {
      const bars = buildXpTrendBars(buildWeeks([1, 100]))

      expect(bars.map(bar => bar.heightPercent)).toEqual([4, 100])
    })
  })

  describe("異常系", () => {
    it("どの週も 0 なら高さは 0", () => {
      expect(buildXpTrendBars(buildWeeks([0, 0])).map(bar => bar.heightPercent)).toEqual([0, 0])
    })
  })
})

describe("hasAnyXp", () => {
  describe("正常系", () => {
    it("XP のある週が 1 つでもあれば true、無ければ false", () => {
      expect(hasAnyXp(buildWeeks([0, 3]))).toBe(true)
      expect(hasAnyXp(buildWeeks([0, 0]))).toBe(false)
    })
  })
})

describe("describePathReachFigure", () => {
  describe("正常系", () => {
    it("現在地のユニットがあれば、その番号を学習中", () => {
      expect(describePathReachFigure({ completed_unit_count: 1, current_unit_number: 2, has_started: true, unit_states: ["completed", "current", "upcoming"] }))
        .toEqual({ suffix: "を学習中", value: "ユニット 2" })
    })

    it("マスを 1 つも埋めていなければ、現在地のユニットはこれから", () => {
      expect(describePathReachFigure({ completed_unit_count: 0, current_unit_number: 1, has_started: false, unit_states: ["current", "upcoming"] }))
        .toEqual({ suffix: "はこれから", value: "ユニット 1" })
    })

    it("全部のユニットを終えていれば、すべて終えた", () => {
      expect(describePathReachFigure({ completed_unit_count: 2, current_unit_number: null, has_started: true, unit_states: ["completed", "completed"] }))
        .toEqual({ suffix: "終えました", value: "すべて" })
    })
  })

  describe("異常系", () => {
    it("進めるマスが無く取り残しだけが残っていれば、取り残しのあるユニットの数", () => {
      expect(describePathReachFigure({ completed_unit_count: 1, current_unit_number: null, has_started: true, unit_states: ["stranded", "completed", "stranded"] }))
        .toEqual({ suffix: "ユニットに残りのマスあり", value: "2" })
    })

    it("残りが鍵のユニットだけなら、数字を出さない", () => {
      expect(describePathReachFigure({ completed_unit_count: 1, current_unit_number: null, has_started: true, unit_states: ["completed", "locked"] }))
        .toEqual({ suffix: "", value: "—" })
    })
  })
})

describe("describeReadingMasteryCaptions", () => {
  describe("正常系", () => {
    it("1 行目に挑戦した回数、2 行目に正答率とアシストなしの正答率を、「·」が行の先頭に来ないようにつないで添える", () => {
      expect(describeReadingMasteryCaptions({ accuracyPercent: 72, attemptCount: 12, noAssistAccuracyPercent: 65 }))
        .toEqual(["解いた問題（挑戦 12 回）", "正答率 72%\u00A0· アシストなしでは 65%"])
    })
  })

  describe("境界値", () => {
    it("まだ挑戦していなければ、挑戦した回数とアシストなしの正答率を添えない", () => {
      expect(describeReadingMasteryCaptions({ accuracyPercent: null, attemptCount: 0, noAssistAccuracyPercent: null }))
        .toEqual(["解いた問題", "正答率 —"])
    })
  })

  describe("異常系", () => {
    it("どの挑戦でもアシストを使っていれば、アシストなしの正答率は —", () => {
      expect(describeReadingMasteryCaptions({ accuracyPercent: 80, attemptCount: 3, noAssistAccuracyPercent: null }))
        .toEqual(["解いた問題（挑戦 3 回）", "正答率 80%\u00A0· アシストなしでは —"])
    })
  })
})
