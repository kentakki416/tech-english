import { Response } from "express"

import { getUserPlanResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

export class UserGetPlanController {
  constructor(
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 自分の今のプラン・その終わりの日時・プランでできることと、今日始めた新しい問題の数と上限を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.plan.getUserPlan(
      req.userId!,
      {
        readingAttemptRepository: this._readingAttemptRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { now: new Date(), promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const plan = result.value
    const response = parseResponse(getUserPlanResponseSchema, {
      ends_at: plan.endsAt === null ? null : plan.endsAt.toISOString(),
      entitlements: {
        can_change_playback_rate: plan.entitlements.canChangePlaybackRate,
        can_follow_highlight: plan.entitlements.canFollowHighlight,
        can_play_by_paragraph: plan.entitlements.canPlayByParagraph,
        can_see_detailed_analytics: plan.entitlements.canSeeDetailedAnalytics,
        daily_new_passage_limit: plan.entitlements.dailyNewPassageLimit,
        should_show_ads: plan.entitlements.shouldShowAds,
        vocabulary_card_limit: plan.entitlements.vocabularyCardLimit,
        vocabulary_daily_review_limit: plan.entitlements.vocabularyDailyReviewLimit,
      },
      plan: plan.plan,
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
