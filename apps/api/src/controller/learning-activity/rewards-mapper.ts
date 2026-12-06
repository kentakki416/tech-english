import type { LearningActivityRewards } from "@repo/api-schema"

import type { LearningActivityRewardsView } from "../../service/learning-activity-service"

export const convertLearningActivityRewardsToResponse = (rewards: LearningActivityRewardsView): LearningActivityRewards => ({
  path: {
    completed_tiles: rewards.path.completedTiles.map((tile) => ({
      is_unit_completed: tile.isUnitCompleted,
      key: tile.key,
      title: tile.title,
      unit_title: tile.unitTitle,
    })),
  },
  streak: {
    current: rewards.streak.current,
    earned_rescue: rewards.streak.earnedRescue,
    is_first_of_day: rewards.streak.isFirstOfDay,
    milestone: rewards.streak.milestone,
    rescued_dates: rewards.streak.rescuedDates,
  },
  xp: {
    breakdown: rewards.xp.breakdown.map((item) => ({ amount: item.amount, count: item.count, kind: item.kind })),
    earned: rewards.xp.earned,
  },
})
