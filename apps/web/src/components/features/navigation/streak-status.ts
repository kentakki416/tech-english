import type { GetUserStatsResponse } from "@repo/api-schema"

export const hasStudiedToday = (streak: GetUserStatsResponse["streak"]): boolean =>
  streak.recent_days.at(-1)?.has_studied ?? false
