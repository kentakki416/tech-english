import type { GetUserPlanResponse } from "@repo/api-schema"

/**
 * 読み上げの Pro だけの使い方を、今のプランで使えるか（api のできることの項目）
 */
export type ReadAloudEntitlements = Pick<GetUserPlanResponse["entitlements"], "can_change_playback_rate" | "can_follow_highlight" | "can_play_by_paragraph">

/**
 * api のできること（entitlements）から読み上げの項目だけを取り出す。プランを読めなかった（null）ときは、どれも使えないことにして全文の等速の再生だけを出す
 */
export const pickReadAloudEntitlements = (entitlements: GetUserPlanResponse["entitlements"] | null): ReadAloudEntitlements => ({
  can_change_playback_rate: entitlements?.can_change_playback_rate ?? false,
  can_follow_highlight: entitlements?.can_follow_highlight ?? false,
  can_play_by_paragraph: entitlements?.can_play_by_paragraph ?? false,
})
