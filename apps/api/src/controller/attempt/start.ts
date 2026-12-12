import { Response } from "express"

import { startAttemptPathParamSchema, startAttemptResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository, ReadingAttemptRepository, UserRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

import { convertInProgressAttemptToResponse } from "./mapper"

export class AttemptStartController {
  constructor(
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _eventTracker: EventTracker,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 問題の挑戦を始める。期限内の挑戦中があればそれを 200 で、無ければ新しく作って 201 で返す（期限切れの挑戦中は先に expired にする）。
   * Free で今日の新しい問題が上限に達していれば 403
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(startAttemptPathParamSchema, req.params)

    const result = await service.attempt.startAttempt(
      { now: new Date(), passageId: id, userId: req.userId! },
      {
        passageRepository: this._passageRepository,
        readingAttemptRepository: this._readingAttemptRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
      },
      { eventTracker: this._eventTracker, promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(startAttemptResponseSchema, convertInProgressAttemptToResponse(result.value.view))
    return res.status(result.value.isCreated ? 201 : 200).json(response)
  }
}
