import { STUDY_WEEKDAYS } from "../../src/const/study-schedule"
import {
  buildWeeklyStudyPlanDays,
  calculateWeeklyStudyMinutes,
  convertDateToStudyWeekday,
  convertStudyScheduleToWeeklyGoal,
  convertWeeklyGoalToStudySchedule,
  isPlannedStudyDate,
  resolveStudyScheduleFromWeeklyGoal,
  sortStudyWeekdays,
} from "../../src/rules/study-schedule"
import type { SavedStudySchedule, StudySchedule } from "../../src/types/study-schedule"

const EVERY_DAY = [...STUDY_WEEKDAYS]

const WEEKDAYS_SCHEDULE: StudySchedule = { dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] }

describe("calculateWeeklyStudyMinutes", () => {
  describe("正常系", () => {
    it.each([
      [{ dailyMinutes: 30, weekdays: ["mon", "wed", "fri"] }, 90],
      [{ dailyMinutes: 10, weekdays: EVERY_DAY }, 70],
      [{ dailyMinutes: 5, weekdays: ["sun"] }, 5],
    ] satisfies [StudySchedule, number][])("%j は週 %i 分", (schedule, expected) => {
      expect(calculateWeeklyStudyMinutes(schedule)).toBe(expected)
    })
  })
})

describe("convertStudyScheduleToWeeklyGoal", () => {
  describe("正常系", () => {
    it("予定があれば学習時間の週の目標にする", () => {
      expect(convertStudyScheduleToWeeklyGoal(WEEKDAYS_SCHEDULE)).toEqual({ metric: "minutes", target: 90 })
    })

    it("予定が無ければ null", () => {
      expect(convertStudyScheduleToWeeklyGoal(null)).toBeNull()
    })
  })
})

describe("convertWeeklyGoalToStudySchedule", () => {
  describe("正常系", () => {
    it.each([
      [1, 5],
      [35, 5],
      /**
       * 7 日分が 35 分（5 分）と 70 分（10 分）の境目は 52.5 分
       */
      [52, 5],
      [53, 10],
      [70, 10],
      /**
       * 10 分と 15 分の境目は 87.5 分
       */
      [87, 10],
      [88, 15],
      /**
       * 15 分と 30 分の境目は 157.5 分
       */
      [157, 15],
      [158, 30],
      [10_080, 30],
    ])("学習時間の週 %i 分は毎日 %i 分", (target, dailyMinutes) => {
      expect(convertWeeklyGoalToStudySchedule({ metric: "minutes", target })).toEqual({ dailyMinutes, weekdays: EVERY_DAY })
    })

    it.each([1, 5, 100])("問題数の週 %i 問は既定の予定（毎日 10 分）", (target) => {
      expect(convertWeeklyGoalToStudySchedule({ metric: "passages", target })).toEqual({ dailyMinutes: 10, weekdays: EVERY_DAY })
    })
  })
})

describe("resolveStudyScheduleFromWeeklyGoal", () => {
  describe("正常系", () => {
    it("週の目標が今の予定から出るものと同じなら、今の予定のまま", () => {
      expect(resolveStudyScheduleFromWeeklyGoal(WEEKDAYS_SCHEDULE, { metric: "minutes", target: 90 })).toBe(WEEKDAYS_SCHEDULE)
    })

    it.each([
      ["学習時間の値が違う", { metric: "minutes", target: 91 }, { dailyMinutes: 15, weekdays: EVERY_DAY }],
      ["指標が問題数", { metric: "passages", target: 90 }, { dailyMinutes: 10, weekdays: EVERY_DAY }],
    ] as const)("%s なら週の目標を予定に直す", (_label, weeklyGoal, expected) => {
      expect(resolveStudyScheduleFromWeeklyGoal(WEEKDAYS_SCHEDULE, weeklyGoal)).toEqual(expected)
    })

    it("今の予定が無ければ週の目標を予定に直す", () => {
      expect(resolveStudyScheduleFromWeeklyGoal(null, { metric: "minutes", target: 70 })).toEqual({ dailyMinutes: 10, weekdays: EVERY_DAY })
    })

    it("週の目標が無ければ予定も無し", () => {
      expect(resolveStudyScheduleFromWeeklyGoal(WEEKDAYS_SCHEDULE, null)).toBeNull()
    })
  })
})

describe("sortStudyWeekdays", () => {
  describe("正常系", () => {
    it("月曜からの順に並べる", () => {
      expect(sortStudyWeekdays(["sun", "fri", "mon"])).toEqual(["mon", "fri", "sun"])
    })

    it("重複は 1 つにする", () => {
      expect(sortStudyWeekdays(["wed", "wed", "tue"])).toEqual(["tue", "wed"])
    })
  })
})

describe("convertDateToStudyWeekday", () => {
  describe("正常系", () => {
    it.each([
      ["2026-12-07", "mon"],
      ["2026-12-09", "wed"],
      ["2026-12-13", "sun"],
      /**
       * 年と月をまたぐ週
       */
      ["2027-01-01", "fri"],
    ] as const)("%s は %s", (date, expected) => {
      expect(convertDateToStudyWeekday(date)).toBe(expected)
    })
  })
})

/**
 * 2026-12-09（水）に保存した、月・水・金に 30 分ずつ学ぶ予定
 */
const SAVED_WEEKDAYS_SCHEDULE: SavedStudySchedule = { savedDate: "2026-12-09", schedule: WEEKDAYS_SCHEDULE }

describe("isPlannedStudyDate", () => {
  describe("正常系", () => {
    it.each([
      ["2026-12-14", true],
      ["2026-12-15", false],
      ["2026-12-18", true],
    ] as const)("保存した後の %s は、予定の曜日なら true（%s）", (date, expected) => {
      expect(isPlannedStudyDate(SAVED_WEEKDAYS_SCHEDULE, date)).toBe(expected)
    })

    it("保存した週は、保存した日より前の曜日も予定した日にする（週の目標と同じ週で数える）", () => {
      expect(isPlannedStudyDate(SAVED_WEEKDAYS_SCHEDULE, "2026-12-07")).toBe(true)
    })

    it("保存した週より前の日は、予定の曜日でも予定した日にしない", () => {
      expect(isPlannedStudyDate(SAVED_WEEKDAYS_SCHEDULE, "2026-12-04")).toBe(false)
    })

    it("予定が無ければ false", () => {
      expect(isPlannedStudyDate(null, "2026-12-07")).toBe(false)
    })
  })
})

describe("buildWeeklyStudyPlanDays", () => {
  const WEEK = { end: "2026-12-13", start: "2026-12-07" }

  describe("正常系", () => {
    it("月曜から日曜の 7 日に、予定した日・学習した日・学習した分・1 日の分数に届いたかを付ける", () => {
      const days = buildWeeklyStudyPlanDays(SAVED_WEEKDAYS_SCHEDULE, WEEK, [
        { date: "2026-12-07", studySeconds: 1800 },
        { date: "2026-12-08", studySeconds: 420 },
        { date: "2026-12-09", studySeconds: 1799 },
      ])

      expect(days).toEqual([
        { date: "2026-12-07", hasStudied: true, isPlanned: true, isReached: true, studyMinutes: 30 },
        { date: "2026-12-08", hasStudied: true, isPlanned: false, isReached: false, studyMinutes: 7 },
        { date: "2026-12-09", hasStudied: true, isPlanned: true, isReached: false, studyMinutes: 29 },
        { date: "2026-12-10", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
        { date: "2026-12-11", hasStudied: false, isPlanned: true, isReached: false, studyMinutes: 0 },
        { date: "2026-12-12", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
        { date: "2026-12-13", hasStudied: false, isPlanned: false, isReached: false, studyMinutes: 0 },
      ])
    })

    it("学習秒数が 0 の日（単語帳を 1 秒未満ずつ答えた）も学習した日にする", () => {
      const [monday] = buildWeeklyStudyPlanDays(SAVED_WEEKDAYS_SCHEDULE, WEEK, [{ date: "2026-12-07", studySeconds: 0 }])

      expect(monday).toEqual({ date: "2026-12-07", hasStudied: true, isPlanned: true, isReached: false, studyMinutes: 0 })
    })

    it("予定していない日は、1 日の分数を超えて学んでも届いたことにしない", () => {
      const days = buildWeeklyStudyPlanDays(SAVED_WEEKDAYS_SCHEDULE, WEEK, [{ date: "2026-12-13", studySeconds: 3600 }])

      expect(days[6]).toEqual({ date: "2026-12-13", hasStudied: true, isPlanned: false, isReached: false, studyMinutes: 60 })
    })
  })
})
