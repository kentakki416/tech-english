/**
 * web・mobile から受け取って記録してよいイベント。
 * ここに入れるとユーザーが自分でリクエストを送るだけで記録を偽造できるので、学習パス・連続日数の救済のように、server が記録してよいかを確かめてから記録するイベントは入れない
 */
export const CLIENT_REPORTABLE_EVENT_NAMES = [
  "ad_click",
  "ad_dismissed",
  "ad_impression",
  "ad_unfilled",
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
  "user_logged_in",
  "weekly_mission_completed",
] as const
