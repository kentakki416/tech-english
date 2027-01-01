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
  // 報酬が返っていない答えは XP が分からないので足さない（送り直すと api が同じ答えの報酬を返す）
  const savedRewards = answers.flatMap(answer => (answer.rewards ? [answer.rewards] : []))
  return {
    breakdown: mergeXpBreakdowns(savedRewards.map(rewards => rewards.xp.breakdown)),
    earned: savedRewards.reduce((sum, rewards) => sum + rewards.xp.earned, 0),
  }
}

/**
 * 単語帳の 1 回分の連続学習日数と週のミッションの報酬（日数・節目・救済・ミッションの達成）を、報酬が返ってきた答えからまとめる。報酬が 1 つも無ければ null
 */
export const summarizeSessionStreak = (answers: readonly SessionAnswerRewards[]): StreakRewardSummary | null =>
  summarizeStreakRewards(answers.flatMap(answer => (answer.rewards ? [answer.rewards] : [])))

/**
 * 単語帳の 1 回分で上がった先のレベル（途中で 2 回以上上がったら一番上）を、報酬が返ってきた答えから返す。上がらなければ null
 */
export const summarizeSessionLevelUp = (answers: readonly SessionAnswerRewards[]): number | null => {
  const levelUps = answers.flatMap(({ rewards }) => (rewards !== null && rewards.level_up !== null ? [rewards.level_up] : []))
  return levelUps.length === 0 ? null : Math.max(...levelUps)
}
