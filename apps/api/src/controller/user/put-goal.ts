import { Response } from "express"

import { type UpdateUserGoalRequest, updateUserGoalRequestSchema, updateUserGoalResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { UserGoalRepository, UserRepository } from "../../repository"
import * as service from "../../service"
import type { StudyScheduleInput } from "../../service/goal-service"

import { convertUserGoalToResponse } from "./goal-mapper"

/**
 * リクエストの予定を service の形にする。study_schedule が無いリクエストは、予定を知らない画面が週の目標を送ったもの
 */
const convertStudyScheduleRequestToInput = (body: UpdateUserGoalRequest): StudyScheduleInput => {
  if (body.study_schedule !== undefined) {
    return {
      studySchedule: body.study_schedule === null
        ? null
        : { dailyMinutes: body.study_schedule.daily_minutes, weekdays: body.study_schedule.weekdays },
    }
  }
  const { weekly_metric: metric, weekly_target: target } = body
  /**
   * スキーマが指標と値を両方あるか両方 null にそろえ、値は 1 以上
   */
  return { weeklyGoal: metric && target ? { metric, target } : null }
}

export class UserPutGoalController {
  constructor(
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
  ) {}

  /**
   * 自分の学習の目標（目標の文・期日・予定）を保存し、保存した目標を返す。予定は週の目標でも受ける
   */
  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(updateUserGoalRequestSchema, req.body)

    const result = await service.goal.saveUserGoal(
      req.userId!,
      { goalText: body.goal_text, targetDate: body.target_date, ...convertStudyScheduleRequestToInput(body) },
      { userGoalRepository: this._userGoalRepository, userRepository: this._userRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(updateUserGoalResponseSchema, { goal: convertUserGoalToResponse(result.value) })
    return res.status(200).json(response)
  }
}
