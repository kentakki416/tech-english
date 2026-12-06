import { Response } from "express"

import {
  answerGrammarExercisePathParamSchema,
  answerGrammarExerciseRequestSchema,
  answerGrammarExerciseResponseSchema,
} from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import {
  GrammarContentRepository,
  GrammarProgressRepository,
  LearningRecordRepository,
  StreakRescueRepository,
  TransactionRunner,
  UserRepository,
} from "../../repository"
import * as service from "../../service"

import { convertGrammarAnswerFromRequest, convertGrammarAnswerResultToResponse, convertGrammarCompletionToResponse } from "./mapper"

export class GrammarAnswerController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _eventTracker: EventTracker,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(answerGrammarExercisePathParamSchema, req.params)
    const data = parseRequest(answerGrammarExerciseRequestSchema, req.body)

    const result = await service.grammarProgress.answerGrammarExercise(
      req.userId!,
      params.section_key,
      {
        activeSeconds: data.active_seconds,
        answer: convertGrammarAnswerFromRequest(data.answer),
        clientActivityId: data.client_activity_id,
        exerciseKey: data.exercise_key,
      },
      this._buildRepo(),
      { eventTracker: this._eventTracker, now: new Date() },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(answerGrammarExerciseResponseSchema, {
      completion: convertGrammarCompletionToResponse(result.value.completion),
      result: convertGrammarAnswerResultToResponse(result.value.exercise, result.value.isCorrect),
    })
    return res.status(200).json(response)
  }

  private _buildRepo() {
    return {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
      learningRecordRepository: this._learningRecordRepository,
      streakRescueRepository: this._streakRescueRepository,
      transactionRunner: this._transactionRunner,
      userRepository: this._userRepository,
    }
  }
}
