import { Response } from "express"

import { getGrammarProgressResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, GrammarProgressRepository, UserSubscriptionRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarProgressToResponse } from "./mapper"

export class GrammarProgressListController {
  constructor(
    private _repo: {
      grammarContentRepository: GrammarContentRepository
      grammarProgressRepository: GrammarProgressRepository
      userSubscriptionRepository: UserSubscriptionRepository
    },
    private _deps: { promoProUntil: Date | null },
  ) {}

  /**
   * 自分の文法の進み（節ごとの正解の数と完了した日時、章末テストごとの最高点・合格・提出の回数）と、今のプランでは確認問題と章末テストに鍵のかかる章を返す。
   * 今の教材に無い節・章末テストの記録は返さない
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.grammarProgress.getGrammarProgress(
      req.userId!,
      this._repo,
      { now: new Date(), promoProUntil: this._deps.promoProUntil },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarProgressResponseSchema, convertGrammarProgressToResponse(result.value))
    return res.status(200).json(response)
  }
}
