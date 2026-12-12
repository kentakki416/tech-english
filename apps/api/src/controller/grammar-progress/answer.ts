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
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
    private _learningRecordRepository: LearningRecordRepository,
    private _streakRescueRepository: StreakRescueRepository,
    private _transactionRunner: TransactionRunner,
    private _userRepository: UserRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _eventTracker: EventTracker,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 文法の節の確認問題 1 問への答えを採点して記録し、正誤・正しい答え・解説と、節を完了できるかを返す。同じ client_activity_id の再送は採点し直さず、記録した正誤を返す。
   * 今のプランでは鍵のかかる章なら 403 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(answerGrammarExercisePathParamSchema, req.params)
    const body = parseRequest(answerGrammarExerciseRequestSchema, req.body)

    const result = await service.grammarProgress.answerGrammarExercise(
      req.userId!,
      params.section_key,
      {
        activeSeconds: body.active_seconds,
        answer: convertGrammarAnswerFromRequest(body.answer),
        clientActivityId: body.client_activity_id,
        exerciseKey: body.exercise_key,
      },
      this._buildAnswerRepositories(),
      { eventTracker: this._eventTracker, now: new Date(), promoProUntil: this._promoProUntil },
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

  /**
   * 確認問題の答えの記録に使う Repository とトランザクションをまとめる
   */
  private _buildAnswerRepositories() {
    return {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
      learningRecordRepository: this._learningRecordRepository,
      streakRescueRepository: this._streakRescueRepository,
      transactionRunner: this._transactionRunner,
      userRepository: this._userRepository,
      userSubscriptionRepository: this._userSubscriptionRepository,
    }
  }
}
