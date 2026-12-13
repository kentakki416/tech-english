import { Response } from "express"

import { reviewVocabularyCardRequestSchema, reviewVocabularyCardResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  LearningRecordRepository,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
} from "../../repository"
import * as service from "../../service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"

export class VocabularyReviewController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _eventTracker: EventTracker,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 単語のカードの復習の答え（覚えていたか）を記録してカードの段階と次に出す日を決め直し、その結果をその活動で得た報酬（XP・連続日数）と合わせて返す。同じ client_review_id の再送と今日の分でないカードへの答えは記録せず、カードの今の状態を返す。
   * Free で単語帳の上限に当たれば 403
   */
  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(reviewVocabularyCardRequestSchema, req.body)
    const now = new Date()

    const reviewedCard = await service.vocabulary.reviewVocabularyCard(
      req.userId!,
      { activeSeconds: body.active_seconds, clientReviewId: body.client_review_id, grade: body.grade, lemma: body.lemma },
      {
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        transactionRunner: this._transactionRunner,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
        vocabularyRepository: this._vocabularyRepository,
      },
      { eventTracker: this._eventTracker, now, promoProUntil: this._promoProUntil },
    )
    if (!reviewedCard.ok) {
      return sendError(req, res, reviewedCard.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { clientReviewId: body.client_review_id, kind: "vocabulary_review" },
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
      due_date: reviewedCard.value.dueDate,
      lemma: reviewedCard.value.lemma,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
      stage: reviewedCard.value.stage,
    })
    return res.status(200).json(response)
  }
}
