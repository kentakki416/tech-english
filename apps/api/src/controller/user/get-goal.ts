import { Response } from "express"

import { getUserGoalResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { UserGoalRepository } from "../../repository"
import * as service from "../../service"

export class UserGetGoalController {
  constructor(private _userGoalRepository: UserGoalRepository) {}

  /**
   * 自分の学習の目標（目標の文・期日・週の指標と値）を返す。目標が無ければ goal を null にする
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.goal.getUserGoal(req.userId!, { userGoalRepository: this._userGoalRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const goal = result.value
    const response = parseResponse(getUserGoalResponseSchema, {
      goal: goal === null
        ? null
        : {
          goal_text: goal.goalText,
          target_date: goal.targetDate,
          weekly_metric: goal.weeklyMetric,
          weekly_target: goal.weeklyTarget,
        },
    })
    return res.status(200).json(response)
  }
}
