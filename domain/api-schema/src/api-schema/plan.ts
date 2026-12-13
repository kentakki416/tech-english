import { z } from "zod"

import { PLANS, SUBSCRIPTION_STATUSES } from "@repo/domain"

export { PLAN_LIMIT_ERROR_CODES } from "@repo/domain"

// ========================================================
// 共通: プラン
// ========================================================

/**
 * プランのスキーマ
 */
export const planSchema = z.enum(PLANS)

export type PlanResponse = z.infer<typeof planSchema>

/**
 * プランでできることと上限のスキーマ
 */
const entitlementsSchema = z.object({
  can_change_playback_rate: z.boolean(),
  can_follow_highlight: z.boolean(),
  can_play_by_paragraph: z.boolean(),
  can_practice_all_grammar_chapters: z.boolean(),
  can_see_detailed_analytics: z.boolean(),
  daily_new_passage_limit: z.number().int().nullable(),
  should_show_ads: z.boolean(),
  vocabulary_card_limit: z.number().int().nullable(),
  vocabulary_daily_review_limit: z.number().int().nullable(),
})

// ========================================================
// GET /api/user/plan - 今のプランとできること
// ========================================================

/**
 * 今のプランとできることのレスポンススキーマ。上限の null は無制限。
 * ends_at は Pro が終わる時刻（ISO 8601）で、Free と期限なしの Pro は null。
 * plans はすべてのプラン（PLANS の順）とそれぞれでできることで、今のプランに依らず同じ。
 * usage.daily_new_passages.used は今日（ユーザーのタイムゾーン）始めた新しい問題の数で、Pro でも数える。
 * subscription は決済（Stripe）の購読で、無ければ null。時刻は ISO 8601 で、current_period_ends_at は今の請求の期間の終わり
 * （更新するなら次の請求の時刻）。checkout.can_start は申し込みの画面へ進めるか（全員 Pro の期間の中・支払いの続いている購読がある・
 * 決済をつないでいない環境では false）、checkout.is_yearly_trial_available は年額の無料体験を使えるか
 */
export const getUserPlanResponseSchema = z.object({
  checkout: z.object({
    can_start: z.boolean(),
    is_yearly_trial_available: z.boolean(),
  }),
  ends_at: z.string().nullable(),
  entitlements: entitlementsSchema,
  plan: planSchema,
  plans: z.array(z.object({
    entitlements: entitlementsSchema,
    plan: planSchema,
  })),
  subscription: z.object({
    cancel_at_period_end: z.boolean(),
    current_period_ends_at: z.string(),
    status: z.enum(SUBSCRIPTION_STATUSES),
    trial_ends_at: z.string().nullable(),
  }).nullable(),
  usage: z.object({
    daily_new_passages: z.object({
      limit: z.number().int().nullable(),
      used: z.number().int(),
    }),
  }),
})

export type GetUserPlanResponse = z.infer<typeof getUserPlanResponseSchema>
