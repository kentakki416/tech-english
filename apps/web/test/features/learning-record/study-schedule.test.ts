import type { GetUserGoalResponse } from "@repo/api-schema"

import {
  formatWeeklyStudyPlan,
  readStudyScheduleFromFormData,
  resolveStudySchedulePlan,
  toggleStudyWeekday,
} from "@/features/learning-record/study-schedule"

/**
 * 選んだ曜日と 1 日の分数を、予定のフォームと同じ name で入れた FormData を作る
 */
const buildFormData = (weekdays: string[], dailyMinutes: string): FormData => {
  const formData = new FormData()
  for (const weekday of weekdays) formData.append("study_weekday", weekday)
  formData.set("daily_minutes", dailyMinutes)
  return formData
}

describe("toggleStudyWeekday", () => {
  describe("正常系", () => {
    it("選んでいない曜日を押すと足し、月曜からの順に並べる", () => {
      expect(toggleStudyWeekday(["wed", "sat"], "mon")).toEqual(["mon", "wed", "sat"])
    })

    it("選んでいる曜日を押すと外す", () => {
      expect(toggleStudyWeekday(["mon", "wed", "sat"], "wed")).toEqual(["mon", "sat"])
    })

    it("最後の 1 つを外すと空になる（予定なし）", () => {
      expect(toggleStudyWeekday(["sun"], "sun")).toEqual([])
    })
  })
})

describe("formatWeeklyStudyPlan", () => {
  describe("正常系", () => {
    it("毎日なら、週の分数と「毎日」の内訳を出す", () => {
      expect(formatWeeklyStudyPlan({ dailyMinutes: 10, weekdays: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] })).toBe("週に 70 分（毎日 10 分）")
    })

    it("毎日でなければ、曜日の数 × 1 日の分数の内訳を出す", () => {
      expect(formatWeeklyStudyPlan({ dailyMinutes: 15, weekdays: ["mon", "wed", "fri"] })).toBe("週に 45 分（3 日 × 15 分）")
    })
  })
})

describe("resolveStudySchedulePlan", () => {
  describe("正常系", () => {
    it("保存済みの予定があれば、その曜日と分数にする", () => {
      const goal: GetUserGoalResponse["goal"] = {
        goal_text: null,
        study_schedule: { daily_minutes: 30, weekdays: ["sat", "sun"] },
        target_date: null,
        weekly_metric: "minutes",
        weekly_target: 60,
      }

      expect(resolveStudySchedulePlan(goal)).toEqual({ dailyMinutes: 30, weekdays: ["sat", "sun"] })
    })

    it("目標が無い・予定が無いときは、曜日を選ばず（予定なし）、1 日の分数を既定の 10 分にする", () => {
      expect(resolveStudySchedulePlan(null)).toEqual({ dailyMinutes: 10, weekdays: [] })
      expect(resolveStudySchedulePlan({ goal_text: "読めるようになる", study_schedule: null, target_date: null, weekly_metric: null, weekly_target: null }))
        .toEqual({ dailyMinutes: 10, weekdays: [] })
    })
  })
})

describe("readStudyScheduleFromFormData", () => {
  describe("正常系", () => {
    it("選んだ曜日と 1 日の分数を、api に送る予定の形にする", () => {
      expect(readStudyScheduleFromFormData(buildFormData(["mon", "thu"], "15"))).toEqual({ daily_minutes: 15, weekdays: ["mon", "thu"] })
    })

    it("曜日を 1 つも選んでいなければ null（予定なし）にする", () => {
      expect(readStudyScheduleFromFormData(buildFormData([], "10"))).toBeNull()
    })
  })
})
