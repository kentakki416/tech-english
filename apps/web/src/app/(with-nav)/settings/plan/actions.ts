"use server"

import { redirect } from "next/navigation"

import { classifyBillingApiFailure } from "@/features/billing/billing-failure"
import { billingApi } from "@/features/billing/billing.api"

/**
 * 支払いの管理を開けなかった理由。billing_unavailable は決済をつないでいない、not_found は申し込んだことが無い、error はそれ以外
 */
export type OpenBillingPortalState = { failure: "billing_unavailable" | "error" | "not_found" | null }

/**
 * api で支払いの管理（Stripe Customer Portal）を開き、その画面へ移る。開けなければ理由を返す
 */
export const openBillingPortalAction = async (): Promise<OpenBillingPortalState> => {
  let portalUrl
  try {
    ({ url: portalUrl } = await billingApi.createPortalSession())
  } catch (error) {
    const failure = classifyBillingApiFailure(error)
    return { failure: failure === "billing_unavailable" || failure === "not_found" ? failure : "error" }
  }
  /**
   * redirect は例外で移るので try の外に置く
   */
  redirect(portalUrl)
}
