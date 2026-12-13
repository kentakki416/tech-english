import { Response } from "express"

import { gradeTrialPassagePathParamSchema, gradeTrialPassageRequestSchema, gradeTrialPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository } from "../../repository"
import * as service from "../../service"

import { convertTrialGradingToResponse } from "./mapper"

export class TrialGradeController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * ログインせずに試した問題の回答を採点し、設問ごとの正誤・正解・解説を返す。回答は保存しない。
   * 今日か前日に試せる問題でなければ 404、問題に無い設問への回答があれば 400 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(gradeTrialPassagePathParamSchema, req.params)
    const body = parseRequest(gradeTrialPassageRequestSchema, req.body)

    const result = await service.trial.gradeTrialPassage(
      {
        answers: body.answers.map((answer) => ({ questionId: answer.question_id, selectedChoiceIndex: answer.selected_choice_index })),
        now: new Date(),
        passageId: id,
      },
      { passageRepository: this._passageRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(gradeTrialPassageResponseSchema, convertTrialGradingToResponse(result.value))
    return res.status(200).json(response)
  }
}
