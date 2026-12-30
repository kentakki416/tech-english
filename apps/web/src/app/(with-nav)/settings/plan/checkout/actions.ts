"use server"

import { redirect } from "next/navigation"
import { z } from "zod"

import type { CheckoutBlockErrorCode } from "@repo/api-schema"

import { classifyBillingApiFailure } from "@/features/billing/billing-failure"
import { billingApi } from "@/features/billing/billing.api"
import { isSameCheckoutQuote, parseCheckoutInterval } from "@/features/billing/checkout"

/**
 * 申し込みを始められなかった理由。agreement_required は同意が無い・送った値が読めない、ほかは決済の API の失敗の理由
 */
export type CheckoutFailure = CheckoutBlockErrorCode | "agreement_required" | "error"

/**
 * quote_changed は、api が作った Checkout Session の体験の有無か体験の終わりが、画面に出した内容と違ったとき。
 * その Session の内容と Checkout の URL を返す
 */
export type StartCheckoutState =
  | { status: "idle" }
  | { failure: CheckoutFailure, status: "failed" }
  | { hasTrial: boolean, status: "quote_changed", trialEndsAt: string | null, url: string }

const startCheckoutFormSchema = z.object({
  agreement: z.literal("on"),
  quotedTrialEndsAt: z.string().datetime().nullable(),
})

/**
 * 同意と月額か年額を確かめ、api で申し込み（Stripe Checkout）を始める。api が作った Session の体験の有無と体験の終わり（分まで）が、
 * 画面に出した内容（quoted_trial_ends_at。体験なしは空）と同じなら Checkout の URL へ移る。違えば移らずに Session の内容と URL を返す。
 * 同意が無い・送った値が読めないときは agreement_required、api が失敗したときはその理由を返す
 */
export const startCheckoutAction = async (_prevState: StartCheckoutState, formData: FormData): Promise<StartCheckoutState> => {
  const interval = parseCheckoutInterval(formData.get("interval")?.toString())
  const parsedForm = startCheckoutFormSchema.safeParse({
    agreement: formData.get("agreement"),
    quotedTrialEndsAt: formData.get("quoted_trial_ends_at") || null,
  })
  if (interval === null || !parsedForm.success) return { failure: "agreement_required", status: "failed" }

  let createdCheckout
  try {
    createdCheckout = await billingApi.createCheckoutSession({ interval })
  } catch (error) {
    const failure = classifyBillingApiFailure(error)
    return { failure: failure === "not_found" ? "error" : failure, status: "failed" }
  }

  const { quotedTrialEndsAt } = parsedForm.data
  if (!isSameCheckoutQuote({ hasTrial: quotedTrialEndsAt !== null, trialEndsAt: quotedTrialEndsAt }, createdCheckout)) {
    return { hasTrial: createdCheckout.has_trial, status: "quote_changed", trialEndsAt: createdCheckout.trial_ends_at, url: createdCheckout.url }
  }
  // redirect は例外で移るので try の外に置く
  redirect(createdCheckout.url)
}
