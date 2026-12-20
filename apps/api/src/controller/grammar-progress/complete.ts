import { Response } from "express"

import {
  completeGrammarSectionPathParamSchema,
  completeGrammarSectionRequestSchema,
  completeGrammarSectionResponseSchema,
} from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningPathRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  TransactionRunner,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../../repository"
import * as service from "../../service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"

export class GrammarCompleteController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningPathRepository: LearningPathRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _weeklyMissionRepository: WeeklyMissionRepository,
    private _eventTracker: EventTracker,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 文法の節を完了にして学習時間を記録し、初めての完了かと、その活動で得た報酬（XP・連続日数・学習パスで埋めたマス）を返す。完了の条件を満たさない初めての完了は 409、今のプランでは鍵のかかる章なら 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(completeGrammarSectionPathParamSchema, req.params)
    const body = parseRequest(completeGrammarSectionRequestSchema, req.body)
    const now = new Date()

    const completion = await service.grammarProgress.completeGrammarSection(
      req.userId!,
      params.section_key,
      { activeSeconds: body.active_seconds, clientActivityId: body.client_activity_id },
      this._buildCompletionRepositories(),
      { eventTracker: this._eventTracker, now, promoProUntil: this._promoProUntil },
    )
    if (!completion.ok) {
      return sendError(req, res, completion.error)
    }

    const rewards = await service.learningActivity.getGrammarPathActivityRewards(
      req.userId!,
      { clientActivityId: body.client_activity_id, kind: "grammar_section_completion" },
      {
        grammarContentRepository: this._grammarContentRepository,
        learningPathRepository: this._learningPathRepository,
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        userRepository: this._userRepository,
        weeklyMissionRepository: this._weeklyMissionRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(completeGrammarSectionResponseSchema, {
      is_first_completion: completion.value.isFirstCompletion,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }

  /**
   * 節の完了の記録に使う Repository とトランザクションをまとめる
   */
  private _buildCompletionRepositories() {
    return {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
      learningPathRepository: this._learningPathRepository,
      learningRecordRepository: this._learningRecordRepository,
      streakRescueRepository: this._streakRescueRepository,
      transactionRunner: this._transactionRunner,
      userGoalRepository: this._userGoalRepository,
      userRepository: this._userRepository,
      userSubscriptionRepository: this._userSubscriptionRepository,
      weeklyMissionRepository: this._weeklyMissionRepository,
    }
  }
}
