import { z } from "zod"

import { BILLING_INTERVALS, SUBSCRIPTION_STATUSES } from "@repo/domain"

export { BILLING_PRICES_YEN, CHECKOUT_BLOCK_ERROR_CODES, CHECKOUT_SESSION_LIFETIME_MINUTES, YEARLY_TRIAL_DAYS } from "@repo/domain"

// ========================================================
// POST /api/billing/checkout-session - 申し込み（Stripe Checkout）を始める
// ========================================================

/**
 * 申し込みを始めるリクエストスキーマ。interval は月額（month）か年額（year）
 */
export const createCheckoutSessionRequestSchema = z.object({
  interval: z.enum(BILLING_INTERVALS),
})

export type CreateCheckoutSessionRequest = z.infer<typeof createCheckoutSessionRequestSchema>

/**
 * 申し込みを始めるレスポンススキーマ。url は Stripe Checkout の画面の URL。
 * has_trial は年額の無料体験を付けたか（年額の体験は 1 人 1 回で、2 回目は体験なし）、trial_ends_at はその体験の終わる時刻（ISO 8601。体験なしは null）。
 * 申し込みを終えると、Stripe は完了の画面（/settings/plan/checkout/complete）へ interval と session_id（Checkout Session の ID）を付けて戻す
 */
export const createCheckoutSessionResponseSchema = z.object({
  has_trial: z.boolean(),
  trial_ends_at: z.string().nullable(),
  url: z.string().url(),
})

export type CreateCheckoutSessionResponse = z.infer<typeof createCheckoutSessionResponseSchema>

// ========================================================
// GET /api/billing/checkout-session/:id - 完了した申し込みでできた購読
// ========================================================

/**
 * 完了した申し込みを読むパスパラメータスキーマ。id は Stripe の Checkout Session の ID（完了の画面の URL の session_id）
 */
export const getCheckoutSessionPathParamSchema = z.object({
  id: z.string().max(255).regex(/^cs_[A-Za-z0-9_]+$/),
})

export type GetCheckoutSessionPathParam = z.infer<typeof getCheckoutSessionPathParamSchema>

/**
 * 完了した申し込みでできた購読のレスポンススキーマ。webhook の反映を待たずに、完了の画面で次の請求を出すため Stripe から読む。
 * amount は次の請求の金額（税込み。通貨の最小の単位で、円なら円）、current_period_ends_at は今の請求の期間の終わり（体験中は体験の終わり。
 * 更新するなら次の請求の時刻）。時刻は ISO 8601
 */
export const getCheckoutSessionResponseSchema = z.object({
  amount: z.number().int(),
  cancel_at_period_end: z.boolean(),
  currency: z.string(),
  current_period_ends_at: z.string(),
  interval: z.enum(BILLING_INTERVALS),
  status: z.enum(SUBSCRIPTION_STATUSES),
  trial_ends_at: z.string().nullable(),
})

export type GetCheckoutSessionResponse = z.infer<typeof getCheckoutSessionResponseSchema>

// ========================================================
// POST /api/billing/portal-session - 支払いの管理（Stripe Customer Portal）を開く
// ========================================================

/**
 * 支払いの管理を開くレスポンススキーマ。url は Stripe Customer Portal の画面の URL
 */
export const createPortalSessionResponseSchema = z.object({
  url: z.string().url(),
})

export type CreatePortalSessionResponse = z.infer<typeof createPortalSessionResponseSchema>

// ========================================================
// POST /api/billing/webhook - Stripe の webhook を受ける
// ========================================================

/**
 * Stripe の webhook を受けたレスポンススキーマ（リクエストは Stripe の署名を検証する生の body）
 */
export const receiveStripeWebhookResponseSchema = z.object({
  received: z.literal(true),
})

export type ReceiveStripeWebhookResponse = z.infer<typeof receiveStripeWebhookResponseSchema>
