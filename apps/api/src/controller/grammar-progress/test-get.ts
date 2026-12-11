import { Response } from "express"

import { getGrammarTestProgressPathParamSchema, getGrammarTestProgressResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, GrammarProgressRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarTestDetailToResponse } from "./mapper"

export class GrammarTestGetController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
  ) {}

  /**
   * 自分の章末テストの成績（最高点・合格したか・提出の回数）と、最後の提出の設問ごとの答えと正誤を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(getGrammarTestProgressPathParamSchema, req.params)

    const result = await service.grammarTest.getGrammarTestProgress(req.userId!, params.chapter_key, {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarTestProgressResponseSchema, convertGrammarTestDetailToResponse(result.value))
    return res.status(200).json(response)
  }
}
