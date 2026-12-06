import { Response } from "express"

import {
  submitGrammarTestPathParamSchema,
  submitGrammarTestRequestSchema,
  submitGrammarTestResponseSchema,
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

import { convertGrammarAnswerFromRequest, convertGrammarTestResultItemToResponse } from "./mapper"

export class GrammarTestSubmitController {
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
    const params = parseRequest(submitGrammarTestPathParamSchema, req.params)
    const data = parseRequest(submitGrammarTestRequestSchema, req.body)
    const now = new Date()

    const result = await service.grammarTest.submitGrammarTest(
      req.userId!,
      {
        activeSeconds: data.active_seconds,
        answers: data.answers.map((item) => ({ answer: convertGrammarAnswerFromRequest(item.answer), exerciseKey: item.exercise_key })),
        chapterKey: params.chapter_key,
        clientActivityId: data.client_activity_id,
      },
      {
        grammarContentRepository: this._grammarContentRepository,
        grammarProgressRepository: this._grammarProgressRepository,
        learningPathRepository: this._learningPathRepository,
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
      },
      { eventTracker: this._eventTracker, now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getGrammarPathActivityRewards(
      req.userId!,
      { clientActivityId: data.client_activity_id, kind: "grammar_test_submission" },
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

    const response = parseResponse(submitGrammarTestResponseSchema, {
      best_correct_count: result.value.bestCorrectCount,
      correct_count: result.value.correctCount,
      exercise_count: result.value.exerciseCount,
      is_best_passed: result.value.isBestPassed,
      is_first_submission: result.value.isFirstSubmission,
      is_passed: result.value.isPassed,
      results: result.value.items.map(convertGrammarTestResultItemToResponse),
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }
}
