import type { GetUserPlanResponse } from "@repo/api-schema"

import type { BillingSubscriptionView } from "../../service/plan-service"

/**
 * 決済（Stripe）の購読を API のレスポンスの形にする。購読が無ければ null
 */
export const convertBillingSubscriptionToResponse = (subscription: BillingSubscriptionView | null): GetUserPlanResponse["subscription"] =>
  subscription === null
    ? null
    : {
      cancel_at_period_end: subscription.cancelAtPeriodEnd,
      current_period_ends_at: subscription.endsAt.toISOString(),
      interval: subscription.billingInterval,
      status: subscription.status,
      trial_ends_at: subscription.trialEndsAt === null ? null : subscription.trialEndsAt.toISOString(),
    }
