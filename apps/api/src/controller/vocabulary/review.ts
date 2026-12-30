import { Response } from "express"

import { reviewVocabularyCardRequestSchema, reviewVocabularyCardResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  TransactionRunner,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  VocabularyRepository,
  WeeklyMissionRepository,
} from "../../repository"
import * as service from "../../service"
import { convertLearningActivityRewardsToResponse } from "../learning-activity/rewards-mapper"

export class VocabularyReviewController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      learningRecordRepository: LearningRecordRepository
      streakRescueRepository: StreakRescueRepository
      transactionRunner: TransactionRunner
      userGoalRepository: UserGoalRepository
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
      vocabularyRepository: VocabularyRepository
      weeklyMissionRepository: WeeklyMissionRepository
    },
    private _deps: { eventTracker: EventTracker; promoProUntil: Date | null },
  ) {}

  /**
   * 単語のカードの復習の答え（覚えていたか）を記録してカードの段階と次に出す日を決め直し、その結果をその活動で得た報酬（XP・連続日数）と合わせて返す。同じ client_review_id の再送と今日の分でないカードへの答えは記録せず、カードの今の状態を返し、
   * Free で単語帳の上限に当たれば 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(reviewVocabularyCardRequestSchema, req.body)
    const now = new Date()

    const reviewedCard = await service.vocabulary.reviewVocabularyCard(
      { activeSeconds: body.active_seconds, clientReviewId: body.client_review_id, grade: body.grade, lemma: body.lemma, userId: req.userId! },
      this._repo,
      { eventTracker: this._deps.eventTracker, now, promoProUntil: this._deps.promoProUntil },
    )
    if (!reviewedCard.ok) {
      return sendError(req, res, reviewedCard.error)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      { activity: { clientReviewId: body.client_review_id, kind: "vocabulary_review" }, userId: req.userId! },
      {
        grammarContentRepository: this._repo.grammarContentRepository,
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

    const response = parseResponse(reviewVocabularyCardResponseSchema, {
      due_date: reviewedCard.value.dueDate,
      lemma: reviewedCard.value.lemma,
      rewards: convertLearningActivityRewardsToResponse(rewards.value),
      stage: reviewedCard.value.stage,
    })
    return res.status(200).json(response)
  }
}
