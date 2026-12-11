import type { LearningActivityRewards } from "@repo/api-schema"

import {
  describeMilestone,
  describeStreakRewardLines,
  shouldCelebrateMilestone,
  summarizeStreakRewards,
} from "@/features/streak/streak-rewards"

/**
 * 1 つの活動の連続日数の報酬を、6 日目・その日の 2 回目以降・節目と救済なしで作る。override で項目を差し替える
 */
const buildStreak = (override: Partial<LearningActivityRewards["streak"]> = {}): LearningActivityRewards["streak"] => ({
  current: 6,
  earned_rescue: false,
  is_first_of_day: false,
  milestone: null,
  rescued_dates: [],
  ...override,
})

describe("summarizeStreakRewards", () => {
  describe("正常系", () => {
    it("1 回分の答えをまとめる（最初・救済・節目・増えた）", () => {
      expect(summarizeStreakRewards([
        buildStreak({ current: 7, earned_rescue: true, is_first_of_day: true, milestone: 7, rescued_dates: ["2026-12-09"] }),
        buildStreak({ current: 7 }),
      ])).toEqual({ current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: ["2026-12-09"] })
    })

    it("救済の日は重ねずに日付の順", () => {
      expect(summarizeStreakRewards([
        buildStreak({ rescued_dates: ["2026-12-09"] }),
        buildStreak({ rescued_dates: ["2026-12-08", "2026-12-09"] }),
      ])?.rescuedDates).toEqual(["2026-12-08", "2026-12-09"])
    })
  })

  describe("異常系", () => {
    it("答えが無ければ null", () => {
      expect(summarizeStreakRewards([])).toBeNull()
    })
  })
})

describe("describeStreakRewardLines", () => {
  describe("正常系", () => {
    it("救済が効いた・節目・増えたの順に 1 行ずつ", () => {
      expect(describeStreakRewardLines({ current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: ["2026-12-09"] })).toEqual([
        "学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました",
        "連続 7 日の節目です",
        "連続 7 日のごほうびに、救済が 1 つ増えました",
      ])
    })
  })

  describe("異常系", () => {
    it("何も無ければ空", () => {
      expect(describeStreakRewardLines({ current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] })).toEqual([])
    })
  })
})

describe("shouldCelebrateMilestone", () => {
  describe("正常系", () => {
    it("その日の最初で節目があれば祝う", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: true, milestone: 30, rescuedDates: [] })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("その日 2 回目・節目なし・null は祝わない", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: false, milestone: 30, rescuedDates: [] })).toBe(false)
      expect(shouldCelebrateMilestone({ current: 8, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [] })).toBe(false)
      expect(shouldCelebrateMilestone(null)).toBe(false)
    })
  })
})

describe("describeMilestone", () => {
  describe("正常系", () => {
    it("数字と単位の間に半角スペース", () => {
      expect(describeMilestone(100)).toBe("100 日連続で学習しました")
    })
  })
})
