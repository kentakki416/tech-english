import { Response } from "express"

import { getGrammarCatalogResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarCatalogToResponse } from "./mapper"

export class GrammarCatalogController {
  constructor(private _grammarContentRepository: GrammarContentRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const result = await service.grammarContent.getGrammarCatalog({ grammarContentRepository: this._grammarContentRepository })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarCatalogResponseSchema, convertGrammarCatalogToResponse(result.value))
    return res.status(200).json(response)
  }
}
