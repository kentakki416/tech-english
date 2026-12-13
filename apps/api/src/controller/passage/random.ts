import { Response } from "express"

import { getRandomPassageQueryStringSchema, getRandomPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository, ReadingAttemptRepository } from "../../repository"
import * as service from "../../service"

export class PassageRandomController {
  constructor(
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
  ) {}

  /**
   * 難易度・タグで絞り込んだ公開中の問題から、まだ提出していない問題を 1 つ選んで ID を返す。無ければ提出済みも含めて選んで is_attempted を true にし、
   * それも無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getRandomPassageQueryStringSchema, req.query)

    const result = await service.passage.getRandomPassageId(
      {
        filter: { difficulties: query.difficulty, tags: query.tag },
        userId: req.userId!,
      },
      { passageRepository: this._passageRepository, readingAttemptRepository: this._readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getRandomPassageResponseSchema, { id: result.value.id, is_attempted: result.value.isAttempted })
    return res.status(200).json(response)
  }
}
