import type { LearningActivityRewards } from "@repo/api-schema"

import type { LearningActivityRewardsView } from "../../service/learning-activity-service"

export const convertLearningActivityRewardsToResponse = (rewards: LearningActivityRewardsView): LearningActivityRewards => ({
  path: {
    completed_tile: rewards.path.completedTile === null
      ? null
      : {
        is_unit_completed: rewards.path.completedTile.isUnitCompleted,
        key: rewards.path.completedTile.key,
        title: rewards.path.completedTile.title,
        unit_title: rewards.path.completedTile.unitTitle,
      },
  },
  streak: {
    current: rewards.streak.current,
    is_first_of_day: rewards.streak.isFirstOfDay,
  },
  xp: {
    breakdown: rewards.xp.breakdown.map((item) => ({ amount: item.amount, count: item.count, kind: item.kind })),
    earned: rewards.xp.earned,
  },
})
