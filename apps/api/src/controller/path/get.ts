import { Response } from "express"

import { getLearningPathResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, LearningPathRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

import { convertLearningPathToResponse } from "./mapper"

export class PathGetController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      learningPathRepository: LearningPathRepository
      userSubscriptionRepository: UserSubscriptionRepository
    },
    private _deps: { promoProUntil: Date | null },
  ) {}

  /**
   * 自分の学習パス（ユニットとマスごとの状態・今のマス）と、演出がまだの埋めたマスのキーを返す。今のプランでは鍵のかかる章のマスは鍵にする
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.learningPath.getLearningPath(
      req.userId!,
      this._repo,
      { now: new Date(), promoProUntil: this._deps.promoProUntil },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getLearningPathResponseSchema, convertLearningPathToResponse(result.value))
    return res.status(200).json(response)
  }
}
