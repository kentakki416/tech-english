import { STUDY_WEEKDAYS } from "../../src/const/study-schedule"
import {
  calculateWeeklyStudyMinutes,
  convertStudyScheduleToWeeklyGoal,
  convertWeeklyGoalToStudySchedule,
  resolveStudyScheduleFromWeeklyGoal,
  sortStudyWeekdays,
} from "../../src/rules/study-schedule"
import type { StudySchedule } from "../../src/types/study-schedule"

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
