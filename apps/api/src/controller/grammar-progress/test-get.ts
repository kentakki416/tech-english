import { Response } from "express"

import { getGrammarTestProgressPathParamSchema, getGrammarTestProgressResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, GrammarProgressRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarTestProgressToResponse } from "./mapper"

export class GrammarTestGetController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(getGrammarTestProgressPathParamSchema, req.params)

    const result = await service.grammarTest.getGrammarTestProgress(req.userId!, params.chapter_key, {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarTestProgressResponseSchema, convertGrammarTestProgressToResponse(result.value))
    return res.status(200).json(response)
  }
}
