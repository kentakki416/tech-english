import "server-only"

import { CHECKOUT_BLOCK_ERROR_CODES, type CheckoutBlockErrorCode, checkoutBlockErrorCodeSchema, errorResponseSchema } from "@repo/api-schema"

import { ApiClientError } from "@/libs/api-client"

/**
 * 決済の API が失敗した理由。billing_unavailable は決済をつないでいない（503）、not_found は申し込みの記録が無い（404）、
 * billing_unavailable 以外の申し込みを始められない理由（CheckoutBlockErrorCode）は 409、error はそれ以外
 */
export type BillingApiFailure = CheckoutBlockErrorCode | "error" | "not_found"

/**
 * 決済の API の失敗（error）を理由に分ける。503 は billing_unavailable、404 は not_found、
 * 409 は details[0].code が billing_unavailable 以外の申し込みを始められない理由ならその理由、ほかはすべて error
 */
export const classifyBillingApiFailure = (error: unknown): BillingApiFailure => {
  if (!(error instanceof ApiClientError)) return "error"
  if (error.status === 503) return "billing_unavailable"
  if (error.status === 404) return "not_found"
  if (error.status !== 409) return "error"
  const blockReason = checkoutBlockErrorCodeSchema.safeParse(errorResponseSchema.safeParse(error.body).data?.details?.[0]?.code).data
  if (blockReason === undefined || blockReason === CHECKOUT_BLOCK_ERROR_CODES.billingUnavailable) return "error"
  return blockReason
}
