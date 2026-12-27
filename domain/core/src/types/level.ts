/**
 * 累計 XP から決めたレベル。progressXp は今のレベルに届いてから貯めた XP、remainingXp は次のレベルまでの XP
 */
export type LevelProgress = {
  level: number
  progressXp: number
  remainingXp: number
}
