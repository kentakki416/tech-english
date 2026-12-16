import "server-only"

import { type GetCheckoutSessionResponse, getCheckoutSessionPathParamSchema } from "@repo/api-schema"

import { classifyBillingApiFailure } from "./billing-failure"
import { billingApi } from "./billing.api"

export type CompletedCheckoutResult =
  | { session: GetCheckoutSessionResponse, status: "completed" }
  | { status: "billing_unavailable" | "not_found" }

/**
 * 完了画面の URL の session_id（Checkout Session の ID）の、完了した申し込みでできた購読を api から読む。
 * ID が無い・形が違う・api が 404 なら not_found、決済をつないでいなければ billing_unavailable。ほかの失敗はそのまま投げる
 */
export const loadCompletedCheckout = async (sessionId: string | string[] | undefined): Promise<CompletedCheckoutResult> => {
  const parsedPathParam = getCheckoutSessionPathParamSchema.safeParse({ id: sessionId })
  if (!parsedPathParam.success) return { status: "not_found" }
  try {
    return { session: await billingApi.getCheckoutSession(parsedPathParam.data.id), status: "completed" }
  } catch (error) {
    const failure = classifyBillingApiFailure(error)
    if (failure === "billing_unavailable" || failure === "not_found") return { status: failure }
    throw error
  }
}
