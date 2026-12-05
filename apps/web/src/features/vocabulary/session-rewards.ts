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
 * 保存できた答え（rewards がある）だけを足す。保存に失敗した答えは api に届いていないので XP も無い
 */
export const summarizeSessionXp = (answers: readonly SessionAnswerRewards[]): SessionXpSummary => {
  const saved = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(saved.map(rewards => rewards.xp.breakdown)),
    earned: saved.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}
