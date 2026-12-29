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
  UserSubscriptionRepository,
} from "../../repository"
import * as service from "../../service"

import { convertGrammarAnswerFromRequest, convertGrammarAnswerResultToResponse, convertGrammarCompletionToResponse } from "./mapper"

export class GrammarAnswerController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      learningRecordRepository: LearningRecordRepository
      streakRescueRepository: StreakRescueRepository
      transactionRunner: TransactionRunner
      userRepository: UserRepository
      userSubscriptionRepository: UserSubscriptionRepository
    },
    private _deps: { eventTracker: EventTracker; promoProUntil: Date | null },
  ) {}

  /**
   * 文法の節の確認問題 1 問への答えを採点して記録し、正誤・正しい答え・解説と、節を完了できるかを返す。同じ client_activity_id の再送は採点し直さず、記録した正誤を返す。
   * 今のプランでは鍵のかかる章なら 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(answerGrammarExercisePathParamSchema, req.params)
    const body = parseRequest(answerGrammarExerciseRequestSchema, req.body)

    const result = await service.grammarProgress.answerGrammarExercise(
      {
        activeSeconds: body.active_seconds,
        answer: convertGrammarAnswerFromRequest(body.answer),
        clientActivityId: body.client_activity_id,
        exerciseKey: body.exercise_key,
        sectionKey: params.section_key,
        userId: req.userId!,
      },
      this._repo,
      { eventTracker: this._deps.eventTracker, now: new Date(), promoProUntil: this._deps.promoProUntil },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(answerGrammarExerciseResponseSchema, {
      completion: convertGrammarCompletionToResponse(result.value.completion),
      result: convertGrammarAnswerResultToResponse(result.value),
    })
    return res.status(200).json(response)
  }
}
