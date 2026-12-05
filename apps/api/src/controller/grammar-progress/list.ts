import { Response } from "express"

import { getGrammarProgressResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository, GrammarProgressRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarProgressToResponse } from "./mapper"

export class GrammarProgressListController {
  constructor(
    private _grammarContentRepository: GrammarContentRepository,
    private _grammarProgressRepository: GrammarProgressRepository,
  ) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.grammarProgress.getGrammarProgress(req.userId!, {
      grammarContentRepository: this._grammarContentRepository,
      grammarProgressRepository: this._grammarProgressRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarProgressResponseSchema, convertGrammarProgressToResponse(result.value))
    return res.status(200).json(response)
  }
}
