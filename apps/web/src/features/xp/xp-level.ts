import type { GetUserStatsResponse } from "@repo/api-schema"

import { formatXpAmount } from "./xp-labels"

export type XpLevel = NonNullable<GetUserStatsResponse["xp"]["level"]>

/**
 * 今のレベルに届いてから次のレベルまでのうち、貯めた割合（0〜1）を返す。今のレベルで貯めた XP と次までの XP がどちらも 0 なら NaN
 */
export const calculateLevelProgress = (level: XpLevel): number => level.progress_xp / (level.progress_xp + level.remaining_xp)

/**
 * XP の札を読み上げる 1 文（「累計 120 XP、レベル 4、次のレベルまで 30 XP」）を返す。level が無ければ（古い api の返事）累計だけ
 */
export const describeXpHud = (total: number, level: XpLevel | null): string => {
  const totalText = `累計 ${formatXpAmount(total)} XP`
  return level === null ? totalText : `${totalText}、レベル ${level.current}、次のレベルまで ${formatXpAmount(level.remaining_xp)} XP`
}

/**
 * レベルが上がったことを読み上げる 1 文（「レベル 5 に上がりました」）を返す
 */
export const describeLevelUp = (level: number): string => `レベル ${level} に上がりました`
