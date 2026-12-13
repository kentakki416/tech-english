import { Response } from "express"

import { getPassagePathParamSchema, getPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository, ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

import { convertAttributionToResponse } from "./mapper"

export class PassageDetailController {
  constructor(
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 問題の挑戦を始める前の概要（題名・難易度・語数・設問の数・制限時間・出典・技術タグ）を、始められるかと期限内の挑戦中、
   * Free の 1 日の上限から見て今日始められるかと合わせて返す。非公開に戻された問題は、期限内の挑戦中があるときだけ返し、無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getPassagePathParamSchema, req.params)

    const result = await service.passage.getPassageOverview(
      { now: new Date(), passageId: id, userId: req.userId! },
      {
        passageRepository: this._passageRepository,
        readingAttemptRepository: this._readingAttemptRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { attribution, canStart, dailyNewPassageLimit, inProgressAttempt, passage, questionCount, serverNow, tags } = result.value
    const response = parseResponse(getPassageResponseSchema, {
      id: passage.id,
      attribution: convertAttributionToResponse(attribution),
      can_start: canStart,
      daily_new_passage_limit: dailyNewPassageLimit
        ? {
          has_attempted: dailyNewPassageLimit.hasAttemptedPassage,
          is_reached: dailyNewPassageLimit.isReached,
          limit: dailyNewPassageLimit.limit,
          remaining: dailyNewPassageLimit.remaining,
          resets_at: dailyNewPassageLimit.resetsAt.toISOString(),
        }
        : null,
      difficulty: passage.difficulty,
      in_progress_attempt: inProgressAttempt
        ? {
          id: inProgressAttempt.id,
          expires_at: inProgressAttempt.expiresAt.toISOString(),
          started_at: inProgressAttempt.startedAt.toISOString(),
        }
        : null,
      question_count: questionCount,
      server_now: serverNow.toISOString(),
      tags,
      time_limit_seconds: passage.timeLimitSeconds,
      title: passage.title,
      word_count: passage.wordCount,
    })
    return res.status(200).json(response)
  }
}
