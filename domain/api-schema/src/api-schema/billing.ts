import { z } from "zod"

import { BILLING_INTERVALS } from "@repo/domain"

export { CHECKOUT_BLOCK_ERROR_CODES } from "@repo/domain"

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
 * has_trial は年額の無料体験を付けたか（年額の体験は 1 人 1 回で、2 回目は体験なし）
 */
export const createCheckoutSessionResponseSchema = z.object({
  has_trial: z.boolean(),
  url: z.string().url(),
})

export type CreateCheckoutSessionResponse = z.infer<typeof createCheckoutSessionResponseSchema>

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
