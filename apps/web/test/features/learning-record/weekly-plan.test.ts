import type { GetUserStatsResponse } from "@repo/api-schema"

import {
  describeWeeklyPlanDay,
  findTodayPlanDay,
  getWeeklyPlanDayLabel,
  resolveStudyPlanSetupHref,
  resolveWeeklyPlanScaleMinutes,
  type WeeklyPlan,
  type WeeklyPlanDay,
} from "@/features/learning-record/weekly-plan"

const TODAY = "2026-12-09"

/**
 * 1 日の予定と学習。既定は予定していない・学んでいない日
 */
const buildDay = (date: string, overrides: Partial<WeeklyPlanDay> = {}): WeeklyPlanDay => ({
  date,
  has_studied: false,
  is_planned: false,
  is_reached: false,
  study_minutes: 0,
  ...overrides,
})

/**
 * 1 日 10 分の予定の、2026-12-07（月）〜 12-13（日）の週。studyMinutes で日ごとの学んだ分を渡す
 */
const buildPlan = (studyMinutes: number[]): WeeklyPlan => ({
  daily_minutes: 10,
  days: studyMinutes.map((minutes, index) => buildDay(`2026-12-${String(7 + index).padStart(2, "0")}`, { has_studied: minutes > 0, study_minutes: minutes })),
})

describe("getWeeklyPlanDayLabel", () => {
  describe("正常系", () => {
    it("月曜からの番号を曜日の 1 字にする", () => {
      expect([0, 1, 2, 3, 4, 5, 6].map(getWeeklyPlanDayLabel)).toEqual(["月", "火", "水", "木", "金", "土", "日"])
    })
  })
})

describe("describeWeeklyPlanDay", () => {
  describe("正常系", () => {
    it.each([
      ["予定して届いた日", buildDay("2026-12-07", { has_studied: true, is_planned: true, is_reached: true, study_minutes: 12 }), "12月7日（月）。予定した日。12 分学習し、目安の 10 分に届きました"],
      ["予定して届かなかった日", buildDay("2026-12-07", { has_studied: true, is_planned: true, study_minutes: 3 }), "12月7日（月）。予定した日。3 分学習（目安 10 分）"],
      ["予定して学ばなかった日", buildDay("2026-12-07", { is_planned: true }), "12月7日（月）。予定した日。学習なし（目安 10 分）"],
      ["予定してまだ学んでいない今日", buildDay(TODAY, { is_planned: true }), "12月9日（水）、今日。予定した日。まだ学習していません（目安 10 分）"],
      ["予定したこの先の日", buildDay("2026-12-11", { is_planned: true }), "12月11日（金）。予定した日（目安 10 分）"],
      ["お休みの日に学んだ日", buildDay("2026-12-08", { has_studied: true, study_minutes: 7 }), "12月8日（火）。お休みの日。7 分学習"],
      ["お休みの日", buildDay("2026-12-13"), "12月13日（日）。お休みの日"],
    ])("%s", (_label, day, expected) => {
      expect(describeWeeklyPlanDay(day, { dailyMinutes: 10, today: TODAY })).toBe(expected)
    })
  })
})

describe("findTodayPlanDay", () => {
  describe("正常系", () => {
    it("今日の 1 日を返す", () => {
      expect(findTodayPlanDay(buildPlan([0, 0, 5, 0, 0, 0, 0]), TODAY)).toEqual(buildDay(TODAY, { has_studied: true, study_minutes: 5 }))
    })
  })

  describe("異常系", () => {
    it("今日が週に無ければ null", () => {
      expect(findTodayPlanDay(buildPlan([0, 0, 0, 0, 0, 0, 0]), "2026-12-14")).toBeNull()
    })
  })
})

describe("resolveStudyPlanSetupHref", () => {
  describe("正常系", () => {
    it("目標がまだ無い人（初回の設定を閉じた人）は初回の設定へ", () => {
      expect(resolveStudyPlanSetupHref(null)).toBe("/welcome")
    })

    it("目標がある人は設定の画面へ", () => {
      const goal = {
        days_left: null,
        goal_text: "続ける",
        is_weekly_achieved: false,
        target_date: null,
        weekly_metric: null,
        weekly_progress: null,
        weekly_target: null,
      } satisfies GetUserStatsResponse["goal"]

      expect(resolveStudyPlanSetupHref(goal)).toBe("/settings")
    })
  })
})

describe("resolveWeeklyPlanScaleMinutes", () => {
  describe("正常系", () => {
    it.each([
      ["学んだ分が 1 日の分数以下なら 1 日の分数", [0, 4, 10, 0, 0, 0, 0], 10],
      ["1 日の分数を超えたら、一番長い日の分", [0, 15, 0, 0, 0, 0, 0], 15],
      ["1 日の分数の 2 倍を超えたら 2 倍", [0, 60, 0, 0, 0, 0, 0], 20],
    ])("%s", (_label, studyMinutes, expected) => {
      expect(resolveWeeklyPlanScaleMinutes(buildPlan(studyMinutes))).toBe(expected)
    })
  })
})
