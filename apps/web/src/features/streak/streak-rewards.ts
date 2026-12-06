import type { LearningActivityRewards } from "@repo/api-schema"

type StreakReward = LearningActivityRewards["streak"]

export type StreakRewardSummary = {
  current: number
  earnedRescue: boolean
  isFirstOfDay: boolean
  milestone: number | null
  rescuedDates: string[]
}

/**
 * 1 回分の活動（単語帳なら 1 回分の答え全部）の連続日数の報酬をまとめる。連続日数は最後の値。
 * その日の最初になるのは最初に保存できた 1 つだけなので、救済・節目・増えたはどれか 1 つにあれば 1 回分にある
 */
export const summarizeStreakRewards = (streaks: readonly StreakReward[]): StreakRewardSummary | null => {
  const latest = streaks.at(-1)
  if (!latest) return null
  return {
    current: latest.current,
    earnedRescue: streaks.some(streak => streak.earned_rescue),
    isFirstOfDay: streaks.some(streak => streak.is_first_of_day),
    milestone: streaks.find(streak => streak.milestone !== null)?.milestone ?? null,
    rescuedDates: [...new Set(streaks.flatMap(streak => streak.rescued_dates))].sort(),
  }
}

export const describeStreakRewardLines = (summary: StreakRewardSummary): string[] => [
  ...(summary.rescuedDates.length > 0 ? [`学習しなかった ${summary.rescuedDates.length} 日を救済でお休みにして、連続日数をつなぎました`] : []),
  ...(summary.milestone !== null ? [`連続 ${summary.milestone} 日の節目です`] : []),
  ...(summary.earnedRescue ? [`連続 ${summary.current} 日のごほうびに、救済が 1 つ増えました`] : []),
]

export const shouldCelebrateMilestone = (summary: StreakRewardSummary | null): summary is StreakRewardSummary & { milestone: number } =>
  summary !== null && summary.isFirstOfDay && summary.milestone !== null

export const describeMilestone = (milestone: number): string => `${milestone} 日連続で学習しました`
