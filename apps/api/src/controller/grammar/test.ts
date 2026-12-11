import { Response } from "express"

import { getGrammarTestPathParamSchema, getGrammarTestResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarTestToResponse } from "./mapper"

export class GrammarTestController {
  constructor(private _grammarContentRepository: GrammarContentRepository) {}

  /**
   * 章末テストの問題（正解を除いた確認問題）を返す。章末テストが無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { chapter_key: chapterKey } = parseRequest(getGrammarTestPathParamSchema, req.params)

    const result = await service.grammarContent.getGrammarTest(chapterKey, {
      grammarContentRepository: this._grammarContentRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarTestResponseSchema, convertGrammarTestToResponse(result.value))
    return res.status(200).json(response)
  }
}
