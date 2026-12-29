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
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      learningPathRepository: LearningPathRepository
      learningRecordRepository: LearningRecordRepository
      streakRescueRepository: StreakRescueRepository
      transactionRunner: TransactionRunner
      userGoalRepository: UserGoalRepository
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
      weeklyMissionRepository: WeeklyMissionRepository
    },
    private _deps: { eventTracker: EventTracker; promoProUntil: Date | null },
  ) {}

  /**
   * 文法の節を完了にして学習時間を記録し、初めての完了かと、その活動で得た報酬（XP・連続日数・学習パスで埋めたマス）を返す。完了の条件を満たさない初めての完了は 409、今のプランでは鍵のかかる章なら 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(completeGrammarSectionPathParamSchema, req.params)
    const body = parseRequest(completeGrammarSectionRequestSchema, req.body)
    const now = new Date()

    const completion = await service.grammarProgress.completeGrammarSection(
      { activeSeconds: body.active_seconds, clientActivityId: body.client_activity_id, sectionKey: params.section_key, userId: req.userId! },
      this._repo,
      { eventTracker: this._deps.eventTracker, now, promoProUntil: this._deps.promoProUntil },
    )
    if (!completion.ok) {
      return sendError(req, res, completion.error)
    }

    const rewards = await service.learningActivity.getGrammarPathActivityRewards(
      { activity: { clientActivityId: body.client_activity_id, kind: "grammar_section_completion" }, userId: req.userId! },
      {
        grammarContentRepository: this._repo.grammarContentRepository,
        learningPathRepository: this._repo.learningPathRepository,
        learningRecordRepository: this._repo.learningRecordRepository,
        streakRescueRepository: this._repo.streakRescueRepository,
        userRepository: this._repo.userRepository,
        weeklyMissionRepository: this._repo.weeklyMissionRepository,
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
}
