import { Response } from "express"

import { getUserStatsResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  UserGoalRepository,
  UserRepository,
  UserSubscriptionRepository,
  WeeklyMissionRepository,
} from "../../repository"
import * as service from "../../service"

import { convertUserStatsToResponse } from "./learning-record-mapper"

export class UserStatsController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _userGoalRepository: UserGoalRepository,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _weeklyMissionRepository: WeeklyMissionRepository,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 自分の学習の成績（学習したことがあるか・今日と累計・連続学習日数と救済・目標の進み・今週の予定と週のミッション・設問の形式ごとの正答率・XP・最近の挑戦）を返す。「今日」「今週」はユーザーのタイムゾーンで決める
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.learningRecord.getUserStats(
      req.userId!,
      {
        grammarContentRepository: this._grammarContentRepository,
        grammarProgressRepository: this._grammarProgressRepository,
        learningRecordRepository: this._learningRecordRepository,
        streakRescueRepository: this._streakRescueRepository,
        userGoalRepository: this._userGoalRepository,
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
        weeklyMissionRepository: this._weeklyMissionRepository,
      },
      { now: new Date(), promoProUntil: this._promoProUntil },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getUserStatsResponseSchema, convertUserStatsToResponse(result.value))
    return res.status(200).json(response)
  }
}
