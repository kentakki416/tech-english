import { Response } from "express"

import { getTrialPassageResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageRepository } from "../../repository"
import * as service from "../../service"

import { convertTrialPassageToResponse } from "./mapper"

export class TrialPassageController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * 今日ログインせずに試せる問題（正解を除いた設問）を返す。試せる問題が無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.trial.getTrialPassage({ now: new Date() }, { passageRepository: this._passageRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getTrialPassageResponseSchema, convertTrialPassageToResponse(result.value))
    return res.status(200).json(response)
  }
}
