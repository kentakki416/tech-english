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
  UserRepository,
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
    private _userRepository: UserRepository,
    private _eventTracker: EventTracker,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(completeGrammarSectionPathParamSchema, req.params)
    const data = parseRequest(completeGrammarSectionRequestSchema, req.body)
    const now = new Date()

    const result = await service.grammarProgress.completeGrammarSection(
      req.userId!,
      params.section_key,
      { activeSeconds: data.active_seconds, clientActivityId: data.client_activity_id },
      this._buildRepo(),
      { eventTracker: this._eventTracker, now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getGrammarPathActivityRewards(
      req.userId!,
      { clientActivityId: data.client_activity_id, kind: "grammar_section_completion" },
      {
        grammarContentRepository: this._grammarContentRepository,
        learningPathRepository: this._learningPathRepository,
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(completeGrammarSectionResponseSchema, {
      is_first_completion: result.value.isFirstCompletion,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }

  private _buildRepo() {
    return {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
      learningPathRepository: this._learningPathRepository,
      learningRecordRepository: this._learningRecordRepository,
      streakRescueRepository: this._streakRescueRepository,
      transactionRunner: this._transactionRunner,
      userRepository: this._userRepository,
    }
  }
}
