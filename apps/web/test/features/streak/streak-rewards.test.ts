import type { LearningActivityRewards } from "@repo/api-schema"

import {
  describeMilestone,
  describeMilestoneShelfItem,
  describeStreakRewardLines,
  hasLongMilestoneNumber,
  shouldCelebrateMilestone,
  summarizeStreakRewards,
} from "@/features/streak/streak-rewards"

/**
 * 1 つの活動の連続日数と週のミッションの報酬を、6 日目・その日の 2 回目以降・節目と救済なし・ミッションの達成なしで作る。
 * override で連続日数の項目を、weeklyMission で週のミッションを差し替える
 */
const buildRewards = (
  override: Partial<LearningActivityRewards["streak"]> = {},
  weeklyMission: LearningActivityRewards["weekly_mission"] = null,
): Pick<LearningActivityRewards, "streak" | "weekly_mission"> => ({
  streak: {
    current: 6,
    earned_rescue: false,
    is_first_of_day: false,
    milestone: null,
    rescued_dates: [],
    ...override,
  },
  weekly_mission: weeklyMission,
})

describe("summarizeStreakRewards", () => {
  describe("正常系", () => {
    it("1 回分の答えをまとめる（最初・救済・節目・増えた）", () => {
      expect(summarizeStreakRewards([
        buildRewards({ current: 7, earned_rescue: true, is_first_of_day: true, milestone: 7, rescued_dates: ["2026-12-09"] }),
        buildRewards({ current: 7 }),
      ])).toEqual({ current: 7, earnedRescue: true, isFirstOfDay: true, milestone: 7, rescuedDates: ["2026-12-09"], weeklyMission: null })
    })

    it("1 回分のどれか 1 つの答えで週のミッションを達成したら、まとめに達成と救済が増えたかを入れる", () => {
      expect(summarizeStreakRewards([
        buildRewards(),
        buildRewards({}, { rescue_earned: true }),
        buildRewards(),
      ])?.weeklyMission).toEqual({ rescueEarned: true })
    })

    it("救済の日は重ねずに日付の順", () => {
      expect(summarizeStreakRewards([
        buildRewards({ rescued_dates: ["2026-12-09"] }),
        buildRewards({ rescued_dates: ["2026-12-08", "2026-12-09"] }),
      ])?.rescuedDates).toEqual(["2026-12-08", "2026-12-09"])
    })
  })

  describe("異常系", () => {
    it("答えが無ければ null", () => {
      expect(summarizeStreakRewards([])).toBeNull()
    })

    it("どの答えでも週のミッションを達成していなければ、ミッションは null", () => {
      expect(summarizeStreakRewards([buildRewards(), buildRewards()])?.weeklyMission).toBeNull()
    })
  })
})

describe("describeStreakRewardLines", () => {
  describe("正常系", () => {
    it("救済が効いた・節目・増えた・週のミッションの達成の順に 1 行ずつ", () => {
      expect(describeStreakRewardLines({
        current: 7,
        earnedRescue: true,
        isFirstOfDay: true,
        milestone: 7,
        rescuedDates: ["2026-12-09"],
        weeklyMission: { rescueEarned: true },
      })).toEqual([
        "学習しなかった 1 日を救済でお休みにして、連続日数をつなぎました",
        "連続 7 日の節目です",
        "連続 7 日のごほうびに、救済が 1 つ増えました",
        "今週のミッションを達成しました。救済が 1 つ増えました",
      ])
    })

    it("週のミッションを達成して救済が増えなかったら、達成だけを言う", () => {
      expect(describeStreakRewardLines({
        current: 3,
        earnedRescue: false,
        isFirstOfDay: true,
        milestone: null,
        rescuedDates: [],
        weeklyMission: { rescueEarned: false },
      })).toEqual(["今週のミッションを達成しました"])
    })

    it("その日 2 回目の活動でも、週のミッションの達成の行は出す", () => {
      expect(describeStreakRewardLines({
        current: 7,
        earnedRescue: false,
        isFirstOfDay: false,
        milestone: 7,
        rescuedDates: [],
        weeklyMission: { rescueEarned: true },
      })).toEqual(["今週のミッションを達成しました。救済が 1 つ増えました"])
    })
  })

  describe("異常系", () => {
    it("何も無ければ空", () => {
      expect(describeStreakRewardLines({ current: 3, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [], weeklyMission: null })).toEqual([])
    })

    it("その日 2 回目なら、節目・救済が返っても連続日数の行を作らない", () => {
      expect(describeStreakRewardLines({ current: 7, earnedRescue: true, isFirstOfDay: false, milestone: 7, rescuedDates: ["2026-12-09"], weeklyMission: null })).toEqual([])
    })
  })
})

describe("shouldCelebrateMilestone", () => {
  describe("正常系", () => {
    it("その日の最初で節目があれば祝う", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: true, milestone: 30, rescuedDates: [], weeklyMission: null })).toBe(true)
    })
  })

  describe("異常系", () => {
    it("その日 2 回目・節目なし・null は祝わない", () => {
      expect(shouldCelebrateMilestone({ current: 30, earnedRescue: false, isFirstOfDay: false, milestone: 30, rescuedDates: [], weeklyMission: null })).toBe(false)
      expect(shouldCelebrateMilestone({ current: 8, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [], weeklyMission: null })).toBe(false)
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

describe("hasLongMilestoneNumber", () => {
  describe("正常系", () => {
    it("1・2 桁の節目（7・30 日）は false", () => {
      expect(hasLongMilestoneNumber(7)).toBe(false)
      expect(hasLongMilestoneNumber(30)).toBe(false)
    })

    it("3 桁の節目（100・365 日）は true", () => {
      expect(hasLongMilestoneNumber(100)).toBe(true)
      expect(hasLongMilestoneNumber(365)).toBe(true)
    })
  })
})

describe("describeMilestoneShelfItem", () => {
  describe("正常系", () => {
    it("取った節目は「達成」で、読み上げに節目の日数を付ける", () => {
      expect(describeMilestoneShelfItem({ days: 7, is_achieved: true, remaining_days: 0 }))
        .toEqual({ caption: "達成", label: "連続 7 日のバッジ、達成" })
    })

    it("まだの節目は、数字の前後に半角スペースを入れて「あと N 日」", () => {
      expect(describeMilestoneShelfItem({ days: 30, is_achieved: false, remaining_days: 28 }))
        .toEqual({ caption: "あと 28 日", label: "連続 30 日のバッジ、あと 28 日" })
    })
  })
})
