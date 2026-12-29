import { Response } from "express"

import { getAttemptPathParamSchema, getAttemptResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  LearningRecordRepository,
  PassageRepository,
  ReadingAttemptRepository,
  StreakRescueRepository,
  UserRepository,
  WeeklyMissionRepository,
} from "../../repository"
import * as service from "../../service"

import { convertExpiredAttemptToResponse, convertInProgressAttemptToResponse, convertSubmittedAttemptToResponse } from "./mapper"

export class AttemptDetailController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      learningRecordRepository: LearningRecordRepository
      passageRepository: PassageRepository
      readingAttemptRepository: ReadingAttemptRepository
      streakRescueRepository: StreakRescueRepository
      userRepository: UserRepository
      weeklyMissionRepository: WeeklyMissionRepository
    },
  ) {}

  /**
   * 自分の挑戦を、状態（挑戦中・期限切れ・提出済み）に合った形で返す。提出済みなら、採点の結果をその提出で得た報酬（XP・連続日数）と合わせて返す。他人の挑戦・無い ID は 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getAttemptPathParamSchema, req.params)
    const now = new Date()

    const result = await service.attempt.getAttempt(
      { attemptId: id, now, userId: req.userId! },
      { passageRepository: this._repo.passageRepository, readingAttemptRepository: this._repo.readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const attempt = result.value
    if (attempt.status !== "submitted") {
      const response = parseResponse(
        getAttemptResponseSchema,
        attempt.status === "in_progress" ? convertInProgressAttemptToResponse(attempt) : convertExpiredAttemptToResponse(attempt),
      )
      return res.status(200).json(response)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      { activity: { attemptId: attempt.id, kind: "reading_submission" }, userId: req.userId! },
      {
        grammarContentRepository: this._repo.grammarContentRepository,
        learningRecordRepository: this._repo.learningRecordRepository,
        streakRescueRepository: this._repo.streakRescueRepository,
        userRepository: this._repo.userRepository,
        weeklyMissionRepository: this._repo.weeklyMissionRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(getAttemptResponseSchema, convertSubmittedAttemptToResponse(attempt, rewards.value))
    return res.status(200).json(response)
  }
}
