import { Request, Response } from "express"

import { getAdminUserCalendarQueryStringSchema, getAdminUserCalendarResponseSchema, getAdminUserCalendarPathParamSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { LearningRecordRepository, UserGoalRepository, UserRepository } from "../../../repository"
import * as service from "../../../service"
import { convertUserCalendarToResponse } from "../../user/learning-record-mapper"

export class AdminUserCalendarController {
  constructor(
    private _learningRecordRepository: LearningRecordRepository,
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * admin が見るユーザーの、指定した期間の日ごとの学習の記録を返す。ユーザーが居なければ 404 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(getAdminUserCalendarPathParamSchema, req.params)
    const query = parseRequest(getAdminUserCalendarQueryStringSchema, req.query)

    const result = await service.adminUser.getAdminUserCalendar(
      id,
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

    const response = parseResponse(getAdminUserCalendarResponseSchema, convertUserCalendarToResponse(result.value))
    return res.status(200).json(response)
  }
}
