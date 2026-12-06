import { Response } from "express"

import { reviewVocabularyCardRequestSchema, reviewVocabularyCardResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningRecordRepository, StreakRescueRepository, TransactionRunner, UserRepository, VocabularyRepository } from "../../repository"
import * as service from "../../service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"

export class VocabularyReviewController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
    private _eventTracker: EventTracker,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const data = parseRequest(reviewVocabularyCardRequestSchema, req.body)
    const now = new Date()

    const result = await service.vocabulary.reviewVocabularyCard(
      req.userId!,
      { activeSeconds: data.active_seconds, clientReviewId: data.client_review_id, grade: data.grade, lemma: data.lemma },
      {
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
        vocabularyRepository: this._vocabularyRepository,
      },
      { eventTracker: this._eventTracker, now },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { clientReviewId: data.client_review_id, kind: "vocabulary_review" },
      {
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(reviewVocabularyCardResponseSchema, {
      due_date: result.value.dueDate,
      lemma: result.value.lemma,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
      stage: result.value.stage,
    })
    return res.status(200).json(response)
  }
}
