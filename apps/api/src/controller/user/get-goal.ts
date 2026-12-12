import { Response } from "express"

import { getUserGoalResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { UserGoalRepository } from "../../repository"
import * as service from "../../service"

import { convertUserGoalToResponse } from "./goal-mapper"

export class UserGetGoalController {
  constructor(private _userGoalRepository: UserGoalRepository) {}

  /**
   * 自分の学習の目標（目標の文・期日・予定と、予定から出す週の目標）を返す。目標が無ければ goal を null にする
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.goal.getUserGoal(req.userId!, { userGoalRepository: this._userGoalRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserGoalResponseSchema, {
      goal: result.value === null ? null : convertUserGoalToResponse(result.value),
    })
    return res.status(200).json(response)
  }
}
