import { Response } from "express"

import { getInProgressAttemptsResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { ReadingAttemptRepository } from "../../repository"
import * as service from "../../service"

import { convertInProgressAttemptListToResponse } from "./mapper"

export class AttemptInProgressListController {
  constructor(private _readingAttemptRepository: ReadingAttemptRepository) {}

  /**
   * 自分の期限内の挑戦中の一覧を、問題の題名・設問の数・期限と合わせて返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.attempt.listInProgressAttempts(
      { now: new Date(), userId: req.userId! },
      { readingAttemptRepository: this._readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getInProgressAttemptsResponseSchema, convertInProgressAttemptListToResponse(result.value))
    return res.status(200).json(response)
  }
}
