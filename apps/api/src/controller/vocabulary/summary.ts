import { Response } from "express"

import { getVocabularySummaryResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { UserRepository, UserSubscriptionRepository, VocabularyRepository } from "../../repository"
import * as service from "../../service"

import { convertVocabularySummaryToResponse } from "./vocabulary-mapper"

export class VocabularySummaryController {
  constructor(
    private _userRepository: UserRepository,
    private _vocabularyRepository: VocabularyRepository,
    private _userSubscriptionRepository: UserSubscriptionRepository,
    private _promoProUntil: Date | null,
  ) {}

  /**
   * 自分の単語のカードの段階ごとの数（新しい・覚えている途中・覚えた）と、今日復習する数・今日出す数・次に出す日、単語帳の上限と使った数を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const result = await service.vocabulary.getVocabularySummary(
      req.userId!,
      {
        userRepository: this._userRepository,
        userSubscriptionRepository: this._userSubscriptionRepository,
        vocabularyRepository: this._vocabularyRepository,
      },
      { now: new Date(), promoProUntil: this._promoProUntil },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getVocabularySummaryResponseSchema, convertVocabularySummaryToResponse(result.value))
    return res.status(200).json(response)
  }
}
