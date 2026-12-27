import type { LearningActivityRewards } from "@repo/api-schema"

import type { LearningActivityRewardsView } from "../../service/learning-activity-service"

/**
 * 学習の活動で得た報酬（XP の内訳・連続学習日数とその達成・学習パスで完了したタイル・週のミッションの達成・上がった先のレベル）を API のレスポンスの形にする
 */
export const convertLearningActivityRewardsToResponse = (rewards: LearningActivityRewardsView): LearningActivityRewards => ({
  level_up: rewards.levelUp,
  path: {
    completed_tiles: rewards.path.completedTiles.map((tile) => ({
      is_unit_completed: tile.isUnitCompleted,
      key: tile.key,
      title: tile.title,
      unit_title: tile.unitTitle,
      was_stranded: tile.wasStranded,
    })),
  },
  streak: {
    current: rewards.streak.current,
    earned_rescue: rewards.streak.earnedRescue,
    is_first_of_day: rewards.streak.isFirstOfDay,
    milestone: rewards.streak.milestone,
    rescued_dates: rewards.streak.rescuedDates,
  },
  weekly_mission: rewards.weeklyMission === null ? null : { rescue_earned: rewards.weeklyMission.rescueEarned },
  xp: {
    breakdown: rewards.xp.breakdown.map((item) => ({ amount: item.amount, count: item.count, kind: item.kind })),
    earned: rewards.xp.earned,
  },
})
