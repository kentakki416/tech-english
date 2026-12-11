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
 * 1 回分の活動（単語帳なら 1 回分の答え全部）の連続日数の報酬を 1 つにまとめる。連続日数は最後の値にし、その日の最初の学習・節目・救済が増えたかは
 * どれか 1 つにあれば 1 回分にあるとし、救済でお休みにした日は重ねずに日付の順に並べる。報酬が 1 つも無ければ null
 */
export const summarizeStreakRewards = (streaks: readonly StreakReward[]): StreakRewardSummary | null => {
  const latestStreak = streaks.at(-1)
  if (!latestStreak) return null
  /**
   * その日の最初の学習になるのは、1 回分のうち最初に保存できた 1 つだけのため、どれか 1 つにあれば 1 回分にあるとする
   */
  return {
    current: latestStreak.current,
    earnedRescue: streaks.some(streak => streak.earned_rescue),
    isFirstOfDay: streaks.some(streak => streak.is_first_of_day),
    milestone: streaks.find(streak => streak.milestone !== null)?.milestone ?? null,
    rescuedDates: [...new Set(streaks.flatMap(streak => streak.rescued_dates))].sort(),
  }
}

/**
 * 完了の画面で連続日数の下に出す行（救済でつないだ・節目・救済が増えた）を、あるものだけこの順に作る
 */
export const describeStreakRewardLines = (summary: StreakRewardSummary): string[] => [
  ...(summary.rescuedDates.length > 0 ? [`学習しなかった ${summary.rescuedDates.length} 日を救済でお休みにして、連続日数をつなぎました`] : []),
  ...(summary.milestone !== null ? [`連続 ${summary.milestone} 日の節目です`] : []),
  ...(summary.earnedRescue ? [`連続 ${summary.current} 日のごほうびに、救済が 1 つ増えました`] : []),
]

/**
 * 節目のお祝いを出すかを決める。その日の最初の学習で節目に届いたときに true を返す
 */
export const shouldCelebrateMilestone = (summary: StreakRewardSummary | null): summary is StreakRewardSummary & { milestone: number } =>
  summary !== null && summary.isFirstOfDay && summary.milestone !== null

/**
 * 節目のお祝いの文（「N 日連続で学習しました」）を作る
 */
export const describeMilestone = (milestone: number): string => `${milestone} 日連続で学習しました`
