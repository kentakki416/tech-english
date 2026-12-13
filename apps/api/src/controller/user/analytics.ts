import { Response } from "express"

import { type GetUserAnalyticsResponse, getUserAnalyticsResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningRecordRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"
import type { DetailedAnalyticsView } from "../../service/learning-analytics-service"

/**
 * 詳しい分析を、レスポンスの形（snake_case）にする
 */
const convertDetailedAnalyticsToResponse = (analytics: DetailedAnalyticsView): GetUserAnalyticsResponse => ({
  can_see_detailed_analytics: analytics.canSeeDetailedAnalytics,
  missed_question_count: analytics.missedQuestionCount,
  missed_questions: analytics.missedQuestions.map(({ attempt, isPassagePublished, passageTitle, question }) => ({
    attempt_id: attempt.id,
    is_passage_published: isPassagePublished,
    passage_id: attempt.passageId,
    passage_title: passageTitle,
    prompt: question.prompt,
    question_id: question.id,
    question_type: question.type,
    study_date: attempt.studyDate,
  })),
  reading_speed_weeks: analytics.readingSpeedWeeks.map((week) => ({ end: week.end, start: week.start, words_per_minute: week.wordsPerMinute })),
  tag_accuracy: analytics.tagAccuracy.map((item) => ({
    accuracy_percent: item.accuracyPercent,
    correct_count: item.correctCount,
    question_count: item.questionCount,
    tag_id: item.tag.id,
    tag_name: item.tag.name,
  })),
  weakest_tag_id: analytics.weakestTagId,
})

export class UserAnalyticsController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 自分の詳しい分析（技術タグ別の正答率・直近 12 週の読む速さ・間違えたままの設問）を返す。今のプランで見られなければ、決まった見本を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.learningAnalytics.getDetailedAnalytics(
      req.userId!,
      {
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { now: new Date(), promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserAnalyticsResponseSchema, convertDetailedAnalyticsToResponse(result.value))
    return res.status(200).json(response)
  }
}
