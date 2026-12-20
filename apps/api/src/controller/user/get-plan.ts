import { Response } from "express"

import { type GetUserPlanResponse, getUserPlanResponseSchema } from "@repo/api-schema"
import { CHECKOUT_BLOCK_ERROR_CODES, type Entitlements } from "@repo/domain"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { ReadingAttemptRepository, StripeCustomerRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

/**
 * プランでできることを、レスポンスの形（snake_case）にする
 */
const convertEntitlementsToResponse = (entitlements: Entitlements): GetUserPlanResponse["entitlements"] => ({
  can_change_playback_rate: entitlements.canChangePlaybackRate,
  can_follow_highlight: entitlements.canFollowHighlight,
  can_play_by_paragraph: entitlements.canPlayByParagraph,
  can_practice_all_grammar_chapters: entitlements.canPracticeAllGrammarChapters,
  can_see_detailed_analytics: entitlements.canSeeDetailedAnalytics,
  daily_new_passage_limit: entitlements.dailyNewPassageLimit,
  should_show_ads: entitlements.shouldShowAds,
  vocabulary_card_limit: entitlements.vocabularyCardLimit,
  vocabulary_daily_review_limit: entitlements.vocabularyDailyReviewLimit,
})

export class UserGetPlanController {
  constructor(
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _stripeCustomerRepository: StripeCustomerRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _deps: { isBillingEnabled: boolean, promoProUntil: Date | null },
  ) {}

  /**
   * 自分の今のプラン・その終わりの日時・プランでできることと、今日始めた新しい問題の数と上限、すべてのプランのできることを返す。
   * 決済の購読と、申し込みを始められるか（始められない理由）・年額の無料体験を使えるか・全員 Pro の期間の終わり・全員 Pro の期間だけで Pro か・
   * 全員 Pro の期間の終わりの知らせを出すかも返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.plan.getUserPlan(
      req.userId!,
      {
        readingAttemptRepository: this._readingAttemptRepository,
        stripeCustomerRepository: this._stripeCustomerRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { isBillingEnabled: this._deps.isBillingEnabled, now: new Date(), promoProUntil: this._deps.promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const plan = result.value
    const response = parseResponse(getUserPlanResponseSchema, {
      checkout: {
        block_reason: plan.checkout.blockReason === null ? null : CHECKOUT_BLOCK_ERROR_CODES[plan.checkout.blockReason],
        can_start: plan.checkout.blockReason === null,
        is_yearly_trial_available: plan.checkout.isYearlyTrialAvailable,
        promo_ends_at: plan.checkout.promoEndsAt === null ? null : plan.checkout.promoEndsAt.toISOString(),
      },
      ends_at: plan.endsAt === null ? null : plan.endsAt.toISOString(),
      entitlements: convertEntitlementsToResponse(plan.entitlements),
      is_promo_pro: plan.isPromoOnlyPro,
      plan: plan.plan,
      plans: plan.plans.map(({ entitlements, plan: planName }) => ({ entitlements: convertEntitlementsToResponse(entitlements), plan: planName })),
      should_show_promo_ending_notice: plan.shouldShowPromoEndingNotice,
      subscription: plan.subscription === null
        ? null
        : {
          cancel_at_period_end: plan.subscription.cancelAtPeriodEnd,
          current_period_ends_at: plan.subscription.endsAt.toISOString(),
          interval: plan.subscription.billingInterval,
          status: plan.subscription.status,
          trial_ends_at: plan.subscription.trialEndsAt === null ? null : plan.subscription.trialEndsAt.toISOString(),
        },
      usage: {
        daily_new_passages: {
          limit: plan.usage.dailyNewPassages.limit,
          used: plan.usage.dailyNewPassages.used,
        },
      },
    })
    return res.status(200).json(response)
  }
}
