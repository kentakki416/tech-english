import { LEVEL_START_XP_TABLE, LEVEL_STEP_XP_GROWTH_BEYOND_TABLE } from "../const/level"
import type { LevelProgress } from "../types/level"

/**
 * レベル（1 から）に届く累計 XP を返す。表（LEVEL_START_XP_TABLE）の先は、表の最後の 1 つ上がるのに要る XP に
 * LEVEL_STEP_XP_GROWTH_BEYOND_TABLE ずつ足しながら伸ばす
 */
export const findLevelStartXp = (level: number): number => {
  const tableLevelCount = LEVEL_START_XP_TABLE.length
  if (level <= tableLevelCount) return LEVEL_START_XP_TABLE[level - 1]
  const lastTableStartXp = LEVEL_START_XP_TABLE[tableLevelCount - 1]
  const lastTableStepXp = lastTableStartXp - LEVEL_START_XP_TABLE[tableLevelCount - 2]
  const levelsBeyondTable = level - tableLevelCount
  return lastTableStartXp
    + levelsBeyondTable * lastTableStepXp
    + LEVEL_STEP_XP_GROWTH_BEYOND_TABLE * levelsBeyondTable * (levelsBeyondTable + 1) / 2
}

/**
 * 累計 XP から、今のレベルと、そのレベルに届いてから貯めた XP・次のレベルまでの XP を返す。境目ちょうどの XP はそのレベルに入る
 */
export const calculateLevelProgress = (totalXp: number): LevelProgress => {
  let level = 1
  while (findLevelStartXp(level + 1) <= totalXp) level += 1
  return {
    level,
    progressXp: totalXp - findLevelStartXp(level),
    remainingXp: findLevelStartXp(level + 1) - totalXp,
  }
}

/**
 * 活動を含めた累計 XP（totalXp）と、その活動で得た XP（earnedXp）から、その活動でレベルが上がったなら上がった先のレベルを返す。
 * 2 つ以上上がったら一番上のレベル。上がらなければ null
 */
export const findLevelUp = ({ earnedXp, totalXp }: { earnedXp: number; totalXp: number }): number | null => {
  const levelAfter = calculateLevelProgress(totalXp).level
  return levelAfter > calculateLevelProgress(totalXp - earnedXp).level ? levelAfter : null
}
