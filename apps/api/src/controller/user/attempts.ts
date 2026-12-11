import { Response } from "express"

import { getUserAttemptsQueryStringSchema, getUserAttemptsResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningRecordRepository, UserRepository } from "../../repository"
import * as service from "../../service"

import { convertUserAttemptsToResponse } from "./learning-record-mapper"

export class UserAttemptsController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * 自分の提出済みの挑戦の記録を、日付で絞り込み、cursor で区切って返す。ユーザーが居なければ 401 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getUserAttemptsQueryStringSchema, req.query)

    const result = await service.learningRecord.getUserAttempts(
      req.userId!,
      { cursor: query.cursor, date: query.date, limit: query.limit },
      { learningRecordRepository: this._learningRecordRepository, userRepository: this._userRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserAttemptsResponseSchema, convertUserAttemptsToResponse(result.value))
    return res.status(200).json(response)
  }
}
