import type { LearningActivityRewards } from "@repo/api-schema"

import { summarizeSessionXp } from "@/features/vocabulary/session-rewards"

const buildRewards = (xp: LearningActivityRewards["xp"]): LearningActivityRewards => ({
  path: { completed_tiles: [] },
  streak: { current: 3, is_first_of_day: false },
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
