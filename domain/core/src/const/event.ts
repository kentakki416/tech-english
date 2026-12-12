/**
 * web・mobile が `POST /api/events` で送ってよいイベント。学習パス・連続日数の救済のように、server が記録してよいかを確かめてから記録するイベントは入れない。
 * クライアントから受け取ると、送るだけで記録を偽造できるため
 */
export const CLIENT_REPORTABLE_EVENT_NAMES = [
  "ad_click",
  "ad_dismissed",
  "ad_impression",
  "ad_unfilled",
  "memo_created",
  "memo_deleted",
  "memo_updated",
  "memo_viewed",
  "plan_page_viewed",
  "upsell_click",
  "upsell_impression",
] as const

export const EVENT_NAMES = [
  ...CLIENT_REPORTABLE_EVENT_NAMES,
  "path_celebration_viewed",
  "path_tile_completed",
  "path_unit_completed",
  "plan_limit_reached",
  "streak_rescue_earned",
  "streak_rescue_used",
] as const
