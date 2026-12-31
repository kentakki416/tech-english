import { Request, Response } from "express"

import { getAdminUserPathParamSchema, getAdminUserResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import {
  AuthAccountRepository,
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  UserGoalRepository,
  UserPlanChangeRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
  WeeklyMissionRepository,
} from "../../../repository"
import * as service from "../../../service"
import { convertUserStatsToResponse } from "../../user/learning-record-mapper"
import { convertBillingSubscriptionToResponse } from "../../user/plan-mapper"
import { convertVocabularySummaryToResponse } from "../../vocabulary/vocabulary-mapper"

import { convertAdminUserToResponse } from "./convert-user-to-response"

export class AdminUserDetailController {
  constructor(
    private _repo: {
      authAccountRepository: AuthAccountRepository
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      learningRecordRepository: LearningRecordRepository
      streakRescueRepository: StreakRescueRepository
      userGoalRepository: UserGoalRepository
      userPlanChangeRepository: UserPlanChangeRepository
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
      vocabularyRepository: VocabularyRepository
      weeklyMissionRepository: WeeklyMissionRepository
    },
    private _deps: { promoProUntil: Date | null },
  ) {}

  /**
   * admin が見るユーザーの詳細（プロフィール・学習の成績・覚えた単語の数・今のプランと決済の購読・プランの変更の履歴の新しい順の数件）を返す。ユーザーが居なければ 404 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(getAdminUserPathParamSchema, req.params)

    const result = await service.adminUser.getAdminUser(
      id,
      this._repo,
      { now: new Date(), promoProUntil: this._deps.promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { plan, planChanges, stats, user, vocabulary } = result.value
    const response = parseResponse(getAdminUserResponseSchema, {
      plan: {
        ends_at: plan.endsAt === null ? null : plan.endsAt.toISOString(),
        is_promo_pro: plan.isPromoOnlyPro,
        plan: plan.plan,
        subscription: convertBillingSubscriptionToResponse(plan.subscription),
      },
      plan_changes: planChanges.map(change => ({
        id: change.id,
        changed_at: change.changedAt.toISOString(),
        ends_at: change.endsAt === null ? null : change.endsAt.toISOString(),
        from_plan: change.fromPlan,
        reason: change.reason,
        source: change.source,
        to_plan: change.toPlan,
      })),
      stats: convertUserStatsToResponse(stats),
      user: { ...convertAdminUserToResponse(user), timezone: user.timezone },
      vocabulary: convertVocabularySummaryToResponse(vocabulary),
    })
    return res.status(200).json(response)
  }
}
