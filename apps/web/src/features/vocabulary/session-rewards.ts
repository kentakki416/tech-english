import type { LearningActivityRewards, XpBreakdownItemResponse } from "@repo/api-schema"

import { type StreakRewardSummary, summarizeStreakRewards } from "@/features/streak/streak-rewards"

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

/**
 * 1 回分の答えのうち、報酬が返ってきた答えの連続日数をまとめる
 */
export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): StreakRewardSummary | null =>
  summarizeStreakRewards(answers.flatMap(answer => (answer.rewards ? [answer.rewards.streak] : [])))
