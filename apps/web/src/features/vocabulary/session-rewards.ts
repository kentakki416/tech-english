import type { LearningActivityRewards, XpBreakdownItemResponse } from "@repo/api-schema"

export type SessionAnswerRewards = {
  rewards: LearningActivityRewards | null
}

export type SessionXpSummary = {
  breakdown: XpBreakdownItemResponse[]
  earned: number
}

/**
 * 答えごとの XP の内訳を 1 つにまとめる。同じ種類（kind）の項目は XP と数を足して 1 行にし、最初に出た順に並べる
 */
const mergeXpBreakdowns = (breakdownLists: readonly (readonly XpBreakdownItemResponse[])[]): XpBreakdownItemResponse[] => {
  const mergedByKind = new Map<XpBreakdownItemResponse["kind"], XpBreakdownItemResponse>()
  for (const item of breakdownLists.flat()) {
    const mergedItem = mergedByKind.get(item.kind)
    mergedByKind.set(item.kind, mergedItem
      ? { amount: mergedItem.amount + item.amount, count: mergedItem.count + item.count, kind: item.kind }
      : { ...item })
  }
  return [...mergedByKind.values()]
}

/**
 * 単語帳の 1 回分で得た XP の合計と内訳を、報酬が返ってきた答え（rewards がある）だけから求める
 */
export const summarizeSessionXp = (answers: readonly SessionAnswerRewards[]): SessionXpSummary => {
  /**
   * 報酬が返っていない答えは XP が分からないので足さない（送り直すと api が同じ答えの報酬を返す）
   */
  const savedRewards = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(savedRewards.map(rewards => rewards.xp.breakdown)),
    earned: savedRewards.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}

export type SessionStreak = {
  current: number
  isFirstOfDay: boolean
}

/**
 * 単語帳の 1 回分の連続学習日数を、報酬が返ってきた答えから求める。日数は最後に保存できた答えの値で、どれか 1 枚がその日の最初の学習なら、
 * この 1 回分もその日の最初とする。報酬が 1 つも無ければ null
 */
export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): SessionStreak | null => {
  const streaks = answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : []))
  const latestStreak = streaks.at(-1)
  if (!latestStreak) return null
  /**
   * その日の最初の学習になるのは、1 回分のうち最初に保存できた 1 枚だけのため
   */
  return { current: latestStreak.current, isFirstOfDay: streaks.some(streak => streak.is_first_of_day) }
}
