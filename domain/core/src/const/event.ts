export const EVENT_NAMES = [
  "memo_created",
  "memo_deleted",
  "memo_updated",
  "memo_viewed",
  "path_celebration_viewed",
  "path_tile_completed",
  "path_unit_completed",
  "streak_rescue_earned",
  "streak_rescue_used",
] as const

export const CLIENT_REPORTABLE_EVENT_NAMES = [
  "memo_created",
  "memo_deleted",
  "memo_updated",
  "memo_viewed",
] as const satisfies readonly (typeof EVENT_NAMES)[number][]
