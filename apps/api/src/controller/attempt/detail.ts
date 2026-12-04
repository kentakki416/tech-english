import { Response } from "express"

import { getAttemptPathParamSchema, getAttemptResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  LearningPathRepository,
  LearningRecordRepository,
  PassageRepository,
  ReadingAttemptRepository,
  UserRepository,
} from "../../repository"
import * as service from "../../service"

import { convertExpiredAttemptToResponse, convertInProgressAttemptToResponse, convertSubmittedAttemptToResponse } from "./mapper"

export class AttemptDetailController {
  constructor(
    private _learningPathRepository: LearningPathRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _passageRepository: PassageRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _userRepository: UserRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getAttemptPathParamSchema, req.params)
    const now = new Date()

    const result = await service.attempt.getAttempt(
      { attemptId: id, now, userId: req.userId! },
      { passageRepository: this._passageRepository, readingAttemptRepository: this._readingAttemptRepository },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const view = result.value
    if (view.status !== "submitted") {
      const response = parseResponse(
        getAttemptResponseSchema,
        view.status === "in_progress" ? convertInProgressAttemptToResponse(view) : convertExpiredAttemptToResponse(view),
      )
      return res.status(200).json(response)
    }

    const rewards = await service.learningActivity.getLearningActivityRewards(
      req.userId!,
      { attemptId: view.id, kind: "reading_submission" },
      {
        learningPathRepository: this._learningPathRepository,
        learningRecordRepository: this._learningRecordRepository,
        userRepository: this._userRepository,
      },
      { now },
    )
    if (!rewards.ok) {
      return sendError(req, res, rewards.error)
    }

    const response = parseResponse(getAttemptResponseSchema, convertSubmittedAttemptToResponse(view, rewards.value))
    return res.status(200).json(response)
  }
}
