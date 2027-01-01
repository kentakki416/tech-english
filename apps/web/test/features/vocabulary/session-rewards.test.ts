import type { LearningActivityRewards } from "@repo/api-schema"

import { summarizeSessionLevelUp, summarizeSessionStreak, summarizeSessionXp } from "@/features/vocabulary/session-rewards"

/**
 * XP（xp）だけを変えた報酬を作る（連続日数と埋まったマスは固定）
 */
const buildRewards = (xp: LearningActivityRewards["xp"]): LearningActivityRewards => ({
  level_up: null,
  path: { completed_tiles: [] },
  streak: { current: 3, earned_rescue: false, is_first_of_day: false, milestone: null, rescued_dates: [] },
  weekly_mission: null,
  xp,
})

const ONE_CARD = buildRewards({ breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }], earned: 1 })

describe("summarizeSessionXp", () => {
  describe("正常系", () => {
    it("保存できた答えの XP と内訳を足す", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: ONE_CARD }, { rewards: ONE_CARD }])).toEqual({
        breakdown: [{ amount: 3, count: 3, kind: "vocabulary_review" }],
        earned: 3,
      })
    })

    it("ユニットの完了の XP も内訳に入る", () => {
      const lastCard = buildRewards({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 21,
      })
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: lastCard }])).toEqual({
        breakdown: [{ amount: 2, count: 2, kind: "vocabulary_review" }, { amount: 20, count: 1, kind: "unit_completed" }],
        earned: 22,
      })
    })
  })

  describe("異常系", () => {
    it("保存できていない答え（rewards が null）は数えない", () => {
      expect(summarizeSessionXp([{ rewards: ONE_CARD }, { rewards: null }])).toEqual({
        breakdown: [{ amount: 1, count: 1, kind: "vocabulary_review" }],
        earned: 1,
      })
    })

    it("今日の分でないカードの答え（XP 0）は 0 のまま", () => {
      const notToday = buildRewards({ breakdown: [], earned: 0 })
      expect(summarizeSessionXp([{ rewards: notToday }])).toEqual({ breakdown: [], earned: 0 })
    })

    it("答えが無ければ 0", () => {
      expect(summarizeSessionXp([])).toEqual({ breakdown: [], earned: 0 })
    })
  })
})

/**
 * 単語 1 枚の報酬の、連続日数（current）とその日の最初の学習か（isFirstOfDay）だけを変えたものを作る
 */
const buildStreakRewards = ({ current, isFirstOfDay }: { current: number, isFirstOfDay: boolean }): LearningActivityRewards => ({
  ...ONE_CARD,
  streak: { current, earned_rescue: false, is_first_of_day: isFirstOfDay, milestone: null, rescued_dates: [] },
})

describe("summarizeSessionStreak", () => {
  describe("正常系", () => {
    it("連続日数は最後に保存できた答えの値で、どれか 1 枚がその日の最初ならこの 1 回分も最初", () => {
      expect(summarizeSessionStreak([
        { rewards: buildStreakRewards({ current: 5, isFirstOfDay: true }) },
        { rewards: buildStreakRewards({ current: 5, isFirstOfDay: false }) },
      ])).toEqual({ current: 5, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [], weeklyMission: null })
    })

    it("その日 2 回目の 1 回分なら isFirstOfDay は false", () => {
      expect(summarizeSessionStreak([
        { rewards: buildStreakRewards({ current: 5, isFirstOfDay: false }) },
        { rewards: buildStreakRewards({ current: 5, isFirstOfDay: false }) },
      ])?.isFirstOfDay).toBe(false)
    })

    it("どれか 1 枚の答えで週のミッションを達成したら、この 1 回分の達成にする", () => {
      expect(summarizeSessionStreak([
        { rewards: buildStreakRewards({ current: 5, isFirstOfDay: false }) },
        { rewards: { ...buildStreakRewards({ current: 5, isFirstOfDay: false }), weekly_mission: { rescue_earned: false } } },
      ])?.weeklyMission).toEqual({ rescueEarned: false })
    })
  })

  describe("異常系", () => {
    it("保存できていない答えは飛ばす", () => {
      expect(summarizeSessionStreak([
        { rewards: buildStreakRewards({ current: 1, isFirstOfDay: true }) },
        { rewards: null },
      ])).toEqual({ current: 1, earnedRescue: false, isFirstOfDay: true, milestone: null, rescuedDates: [], weeklyMission: null })
    })

    it("保存できた答えが無ければ null", () => {
      expect(summarizeSessionStreak([{ rewards: null }])).toBeNull()
      expect(summarizeSessionStreak([])).toBeNull()
    })
  })
})

describe("summarizeSessionLevelUp", () => {
  describe("正常系", () => {
    it("どれか 1 枚の答えでレベルが上がったら、その上がった先のレベルを返す", () => {
      expect(summarizeSessionLevelUp([{ rewards: ONE_CARD }, { rewards: { ...ONE_CARD, level_up: 3 } }, { rewards: ONE_CARD }])).toBe(3)
    })

    it("1 回分の途中で 2 回上がったら、一番上のレベルを返す", () => {
      expect(summarizeSessionLevelUp([{ rewards: { ...ONE_CARD, level_up: 3 } }, { rewards: { ...ONE_CARD, level_up: 4 } }])).toBe(4)
    })
  })

  describe("異常系", () => {
    it("どの答えでも上がっていなければ null", () => {
      expect(summarizeSessionLevelUp([{ rewards: ONE_CARD }, { rewards: ONE_CARD }])).toBeNull()
    })

    it("保存できていない答えは飛ばし、保存できた答えが無ければ null", () => {
      expect(summarizeSessionLevelUp([{ rewards: null }, { rewards: { ...ONE_CARD, level_up: 2 } }])).toBe(2)
      expect(summarizeSessionLevelUp([{ rewards: null }])).toBeNull()
      expect(summarizeSessionLevelUp([])).toBeNull()
    })
  })
})
