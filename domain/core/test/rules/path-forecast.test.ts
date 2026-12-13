import { resolvePathProgress } from "../../src/rules/learning-path"
import { forecastPathCompletion } from "../../src/rules/path-forecast"
import type { PathUnitDefinition } from "../../src/types/learning-path"
import type { StudySchedule } from "../../src/types/study-schedule"

/**
 * 節 1 つと章末テストの 2 マス（どちらも 10 分）のユニットを作る
 */
const buildUnit = (key: string, title: string): PathUnitDefinition => ({
  chapterKey: key,
  description: "",
  key,
  tiles: [
    { key: `${key}.basics`, kind: "grammar_section", minutes: 10, sectionKey: `${key}.basics`, sectionKind: "read", title: "S" },
    { chapterKey: key, key: `${key}.test`, kind: "grammar_test", minutes: 10, title: "T" },
  ],
  title,
})

const UNITS = [buildUnit("c1", "U1"), buildUnit("c2", "U2")]

/**
 * 月・水・金に 1 日 10 分
 */
const SCHEDULE: StudySchedule = { dailyMinutes: 10, weekdays: ["mon", "wed", "fri"] }

/**
 * 日曜
 */
const TODAY = "2026-12-13"

/**
 * 埋めたマスのキーと鍵のユニットから、テストのパスの進み具合を求める
 */
const resolveProgress = (completedTileKeys: string[] = [], lockedUnitKeys: ReadonlySet<string> = new Set()) =>
  resolvePathProgress({
    completions: completedTileKeys.map((tileKey) => ({ completedAt: new Date("2026-12-01T00:00:00Z"), tileKey })),
    lockedUnitKeys,
    units: UNITS,
  })

describe("forecastPathCompletion", () => {
  describe("正常系", () => {
    it("明日から予定した日ごとに 1 日の分数ずつ進め、ユニットが終わる日を定義の順に返す", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(), schedule: SCHEDULE, targetDate: null, today: TODAY })).toEqual({
        lockedUnitCount: 0,
        targetUnitNumber: null,
        units: [
          { completionDate: "2026-12-16", title: "U1", unitNumber: 1 },
          { completionDate: "2026-12-21", title: "U2", unitNumber: 2 },
        ],
      })
    })

    it("埋めたマスの時間は数えず、終えたユニットは出さない", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(["c1.basics"]), schedule: SCHEDULE, targetDate: null, today: TODAY }).units).toEqual([
        { completionDate: "2026-12-14", title: "U1", unitNumber: 1 },
        { completionDate: "2026-12-18", title: "U2", unitNumber: 2 },
      ])
      expect(forecastPathCompletion({ progress: resolveProgress(["c1.basics", "c1.test"]), schedule: SCHEDULE, targetDate: null, today: TODAY }).units).toEqual([
        { completionDate: "2026-12-16", title: "U2", unitNumber: 2 },
      ])
    })

    it("取り残しのマスも残りの時間に数える", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(["c2.basics"]), schedule: SCHEDULE, targetDate: null, today: TODAY }).units).toEqual([
        { completionDate: "2026-12-16", title: "U1", unitNumber: 1 },
        { completionDate: "2026-12-18", title: "U2", unitNumber: 2 },
      ])
    })

    it("1 日の分数がマスより長ければ、1 日に 2 マス以上進む", () => {
      const schedule: StudySchedule = { dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] }

      expect(forecastPathCompletion({ progress: resolveProgress(), schedule, targetDate: null, today: TODAY }).units.map((unit) => unit.completionDate))
        .toEqual(["2026-12-14", "2026-12-16"])
    })

    it("鍵のマスのあるユニットは飛ばして先のユニットを見通し、飛ばした数を返す", () => {
      expect(forecastPathCompletion({ progress: resolveProgress([], new Set(["c1"])), schedule: SCHEDULE, targetDate: null, today: TODAY })).toEqual({
        lockedUnitCount: 1,
        targetUnitNumber: null,
        units: [{ completionDate: "2026-12-16", title: "U2", unitNumber: 2 }],
      })
    })
  })

  describe("境界値", () => {
    it("目標日ちょうどに終わるユニットは、目標日までに終わるに含める", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(), schedule: SCHEDULE, targetDate: "2026-12-21", today: TODAY }).targetUnitNumber).toBe(2)
      expect(forecastPathCompletion({ progress: resolveProgress(), schedule: SCHEDULE, targetDate: "2026-12-20", today: TODAY }).targetUnitNumber).toBe(1)
    })

    it("今日が予定した曜日でも、今日の分は数えない（明日から）", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(["c1.basics"]), schedule: SCHEDULE, targetDate: null, today: "2026-12-14" }).units[0])
        .toEqual({ completionDate: "2026-12-16", title: "U1", unitNumber: 1 })
    })
  })

  describe("異常系", () => {
    it("目標日までに終わるユニットが無ければ、目標日のユニットは null", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(), schedule: SCHEDULE, targetDate: "2026-12-15", today: TODAY }).targetUnitNumber).toBeNull()
    })

    it("目標日が過ぎていれば、目標日のユニットは null", () => {
      expect(forecastPathCompletion({ progress: resolveProgress(), schedule: SCHEDULE, targetDate: "2026-12-01", today: TODAY }).targetUnitNumber).toBeNull()
    })

    it("全部のユニットを終えていれば、見通しのユニットは空", () => {
      expect(forecastPathCompletion({
        progress: resolveProgress(["c1.basics", "c1.test", "c2.basics", "c2.test"]),
        schedule: SCHEDULE,
        targetDate: "2027-01-31",
        today: TODAY,
      })).toEqual({ lockedUnitCount: 0, targetUnitNumber: null, units: [] })
    })
  })
})
