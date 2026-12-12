import { Response } from "express"

import { getUserCalendarQueryStringSchema, getUserCalendarResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningRecordRepository, UserGoalRepository, UserRepository } from "../../repository"
import * as service from "../../service"

import { convertUserCalendarToResponse } from "./learning-record-mapper"

export class UserCalendarController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * 自分の from〜to の日ごとの学習の記録（挑戦・単語の復習・学習時間と濃さ・予定した日か）を、学習していない日も含めて返す。ユーザーが居なければ 401 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getUserCalendarQueryStringSchema, req.query)

    const result = await service.learningRecord.getUserCalendar(
      req.userId!,
      { from: query.from, to: query.to },
      {
        learningRecordRepository: this._learningRecordRepository,
        userGoalRepository: this._userGoalRepository,
        userRepository: this._userRepository,
      },
      { now: new Date() },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserCalendarResponseSchema, convertUserCalendarToResponse(result.value))
    return res.status(200).json(response)
  }
}
