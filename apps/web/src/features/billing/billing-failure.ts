import "server-only"

import { CHECKOUT_BLOCK_ERROR_CODES, errorResponseSchema } from "@repo/api-schema"

import { ApiClientError } from "@/libs/api-client"

/**
 * 決済の API が失敗した理由。billing_unavailable は決済をつないでいない（503）、not_found は申し込みの記録が無い（404）、
 * manual_pro・promo_period・subscription_ongoing は申し込みを始められない（409）、error はそれ以外
 */
export type BillingApiFailure = "billing_unavailable" | "error" | "manual_pro" | "not_found" | "promo_period" | "subscription_ongoing"

/**
 * 決済の API の失敗（error）を理由に分ける。503 は billing_unavailable、404 は not_found、
 * 409 は details[0].code が manual_pro・promo_period・subscription_ongoing ならその理由、ほかはすべて error
 */
export const classifyBillingApiFailure = (error: unknown): BillingApiFailure => {
  if (!(error instanceof ApiClientError)) return "error"
  if (error.status === 503) return "billing_unavailable"
  if (error.status === 404) return "not_found"
  if (error.status !== 409) return "error"
  const code = errorResponseSchema.safeParse(error.body).data?.details?.[0]?.code
  if (code === CHECKOUT_BLOCK_ERROR_CODES.manualPro || code === CHECKOUT_BLOCK_ERROR_CODES.promoPeriod || code === CHECKOUT_BLOCK_ERROR_CODES.subscriptionOngoing) return code
  return "error"
}
