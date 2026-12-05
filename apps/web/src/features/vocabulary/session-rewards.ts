import type { LearningActivityRewards, XpBreakdownItemResponse } from "@repo/api-schema"

export type SessionAnswerRewards = {
  rewards: LearningActivityRewards | null
}

export type SessionXpSummary = {
  breakdown: XpBreakdownItemResponse[]
  earned: number
}

/**
 * 同じ種類の項目は 1 行にまとめ、最初に出た順に並べる
 */
const mergeXpBreakdowns = (lists: readonly (readonly XpBreakdownItemResponse[])[]): XpBreakdownItemResponse[] => {
  const merged = new Map<XpBreakdownItemResponse["kind"], XpBreakdownItemResponse>()
  for (const item of lists.flat()) {
    const current = merged.get(item.kind)
    merged.set(item.kind, current
      ? { amount: current.amount + item.amount, count: current.count + item.count, kind: item.kind }
      : { ...item })
  }
  return [...merged.values()]
}

/**
 * 報酬が返ってきた答え（rewards がある）だけを足す。報酬が返っていない答えは XP が分からない（送り直すと api が同じ答えの報酬を返す）
 */
export const summarizeSessionXp = (answers: readonly SessionAnswerRewards[]): SessionXpSummary => {
  const saved = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(saved.map(rewards => rewards.xp.breakdown)),
    earned: saved.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}

export type SessionStreak = {
  current: number
  isFirstOfDay: boolean
}

/**
 * 連続日数は最後に保存できた答えの値。その日の最初の学習になるのは 1 回分のうち最初に保存できた 1 枚だけなので、どれか 1 枚が最初ならこの 1 回分も最初とする
 */
export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): SessionStreak | null => {
  const streaks = answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : []))
  const latest = streaks.at(-1)
  if (!latest) return null
  return { current: latest.current, isFirstOfDay: streaks.some(streak => streak.is_first_of_day) }
}
