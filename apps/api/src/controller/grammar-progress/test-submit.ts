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
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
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
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _weeklyMissionRepository: WeeklyMissionRepository,
    private _eventTracker: EventTracker,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 章末テストの答えをまとめて採点して記録し、正答数・合格したか・最高点と設問ごとの正誤を、その活動で得た報酬（XP・連続日数・学習パスで埋めたマス）と合わせて返す。同じ client_activity_id の再送は採点し直さない。
   * 今のプランでは鍵のかかる章なら 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(submitGrammarTestPathParamSchema, req.params)
    const body = parseRequest(submitGrammarTestRequestSchema, req.body)
    const now = new Date()

    const submission = await service.grammarTest.submitGrammarTest(
      req.userId!,
      {
        activeSeconds: body.active_seconds,
        answers: body.answers.map((item) => ({ answer: convertGrammarAnswerFromRequest(item.answer), exerciseKey: item.exercise_key })),
        chapterKey: params.chapter_key,
        clientActivityId: body.client_activity_id,
      },
      {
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
      },
      { eventTracker: this._eventTracker, now, promoProUntil: this._promoProUntil },
    )
    if (!submission.ok) {
      return sendError(req, res, submission.error)
    }

    const rewards = await service.learningActivity.getGrammarPathActivityRewards(
      req.userId!,
      { clientActivityId: body.client_activity_id, kind: "grammar_test_submission" },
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

    const response = parseResponse(submitGrammarTestResponseSchema, {
      best_correct_count: submission.value.bestCorrectCount,
      correct_count: submission.value.correctCount,
      exercise_count: submission.value.exerciseCount,
      is_best_passed: submission.value.isBestPassed,
      is_first_submission: submission.value.isFirstSubmission,
      is_passed: submission.value.isPassed,
      results: submission.value.items.map(convertGrammarTestResultItemToResponse),
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
    })
    return res.status(200).json(response)
  }
}
