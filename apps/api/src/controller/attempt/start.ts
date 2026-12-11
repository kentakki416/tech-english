import { Response } from "express"

import { startAttemptPathParamSchema, startAttemptResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository, ReadingAttemptRepository, UserRepository } from "../../repository"
import * as service from "../../service"

import { convertInProgressAttemptToResponse } from "./mapper"

export class AttemptStartController {
  constructor(
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * 問題の挑戦を始める。期限内の挑戦中があればそれを 200 で、無ければ新しく作って 201 で返す（期限切れの挑戦中は先に expired にする）
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(startAttemptPathParamSchema, req.params)

    const result = await service.attempt.startAttempt(
      { now: new Date(), passageId: id, userId: req.userId! },
      {
        passageRepository: this._passageRepository,
        readingAttemptRepository: this._readingAttemptRepository,
        userRepository: this._userRepository,
      },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(startAttemptResponseSchema, convertInProgressAttemptToResponse(result.value.view))
    return res.status(result.value.isCreated ? 201 : 200).json(response)
  }
}
