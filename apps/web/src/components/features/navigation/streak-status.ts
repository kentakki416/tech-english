import type { GetUserStatsResponse } from "@repo/api-schema"

/**
 * 連続学習日数の直近の日の並びのうち、最後の日（今日）に学習していれば true を返す。並びが空なら false
 */
export const hasStudiedToday = (streak: GetUserStatsResponse["streak"]): boolean =>
  streak.recent_days.at(-1)?.has_studied ?? false
