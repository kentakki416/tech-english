import { Response } from "express"

import { getGrammarSectionProgressPathParamSchema, getGrammarSectionProgressResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, GrammarProgressRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarSectionProgressToResponse } from "./mapper"

export class GrammarSectionProgressController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const params = parseRequest(getGrammarSectionProgressPathParamSchema, req.params)

    const result = await service.grammarProgress.getGrammarSectionProgress(req.userId!, params.section_key, {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarSectionProgressResponseSchema, convertGrammarSectionProgressToResponse(result.value))
    return res.status(200).json(response)
  }
}
