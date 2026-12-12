import { Response } from "express"

import { getUserHistoryQueryStringSchema, getUserHistoryResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, LearningRecordRepository, UserRepository } from "../../repository"
import * as service from "../../service"

import { convertUserStudyHistoryToResponse } from "./learning-record-mapper"

export class UserHistoryController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * 自分の学習履歴（読解・文法・単語帳）を、学習した日ごとに新しい順で返す。date ならその日だけ、before ならその日より前を返す。ユーザーが居なければ 401 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const query = parseRequest(getUserHistoryQueryStringSchema, req.query)

    const result = await service.learningRecord.getUserStudyHistory(
      req.userId!,
      { before: query.before, date: query.date, limit: query.limit },
      {
        grammarContentRepository: this._grammarContentRepository,
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
      },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserHistoryResponseSchema, convertUserStudyHistoryToResponse(result.value))
    return res.status(200).json(response)
  }
}
