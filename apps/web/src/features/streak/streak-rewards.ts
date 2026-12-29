import type { GetUserStatsResponse, LearningActivityRewards } from "@repo/api-schema"

type ActivityRewards = Pick<LearningActivityRewards, "streak" | "weekly_mission">

type StreakMilestone = GetUserStatsResponse["streak"]["milestones"][number]

export type StreakRewardSummary = {
  current: number
  earnedRescue: boolean
  isFirstOfDay: boolean
  milestone: number | null
  rescuedDates: string[]
  /**
   * 1 回分の活動で今週の週のミッションを達成しなければ null
   */
  weeklyMission: { rescueEarned: boolean } | null
}

/**
 * 1 回分の活動（単語帳なら 1 回分の答え全部）の連続日数と週のミッションの報酬を 1 つにまとめる。連続日数は最後の値にし、その日の最初の学習・節目・救済が増えたかは
 * どれか 1 つにあれば 1 回分にあるとし、救済でお休みにした日は重ねずに日付の順に並べる。週のミッションは達成した答えの値にする。報酬が 1 つも無ければ null
 */
export const summarizeStreakRewards = (rewardsList: readonly ActivityRewards[]): StreakRewardSummary | null => {
  const streaks = rewardsList.map(rewards => rewards.streak)
  const latestStreak = streaks.at(-1)
  if (!latestStreak) return null
  /**
   * 週のミッションの達成は 1 つの週に 1 回だけなので、達成した答えは 1 回分に多くて 1 つ
   */
  const weeklyMission = rewardsList.find(rewards => rewards.weekly_mission !== null)?.weekly_mission ?? null
  /**
   * その日の最初の学習になるのは、1 回分のうち最初に保存できた 1 つだけのため、どれか 1 つにあれば 1 回分にあるとする
   */
  return {
    current: latestStreak.current,
    earnedRescue: streaks.some(streak => streak.earned_rescue),
    isFirstOfDay: streaks.some(streak => streak.is_first_of_day),
    milestone: streaks.find(streak => streak.milestone !== null)?.milestone ?? null,
    rescuedDates: [...new Set(streaks.flatMap(streak => streak.rescued_dates))].sort(),
    weeklyMission: weeklyMission && { rescueEarned: weeklyMission.rescue_earned },
  }
}

/**
 * 完了の画面で連続日数の下に出す行（救済でつないだ・節目・救済が増えた・週のミッションを達成した）を、あるものだけこの順に作る。
 * 週のミッションの行のほかは、その日の最初の学習のときだけ作る
 */
export const describeStreakRewardLines = (summary: StreakRewardSummary): string[] => [
  ...(summary.isFirstOfDay
    ? [
      ...(summary.rescuedDates.length > 0 ? [`学習しなかった ${summary.rescuedDates.length} 日を救済でお休みにして、連続日数をつなぎました`] : []),
      ...(summary.milestone !== null ? [`連続 ${summary.milestone} 日の節目です`] : []),
      ...(summary.earnedRescue ? [`連続 ${summary.current} 日のごほうびに、救済が 1 つ増えました`] : []),
    ]
    : []),
  ...(summary.weeklyMission === null
    ? []
    : [summary.weeklyMission.rescueEarned ? "今週のミッションを達成しました。救済が 1 つ増えました" : "今週のミッションを達成しました"]),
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

/**
 * 節目の日数が 3 桁以上かを返す
 */
export const hasLongMilestoneNumber = (milestone: number): boolean => String(milestone).length >= 3

/**
 * 進捗の棚のバッジ 1 つの下に出す一言（取ったら「達成」、まだなら「あと N 日」）と、読み上げの文（「連続 7 日のバッジ、達成」）を作る
 */
export const describeMilestoneShelfItem = (milestone: StreakMilestone): { caption: string, label: string } => {
  const caption = milestone.is_achieved ? "達成" : `あと ${milestone.remaining_days} 日`
  return { caption, label: `連続 ${milestone.days} 日のバッジ、${caption}` }
}
