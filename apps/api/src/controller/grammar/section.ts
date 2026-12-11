import { Response } from "express"

import { getGrammarSectionPathParamSchema, getGrammarSectionResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { GrammarContentRepository } from "../../repository"
import * as service from "../../service"

import { convertGrammarSectionToResponse } from "./mapper"

export class GrammarSectionController {
  constructor(private _grammarContentRepository: GrammarContentRepository) {}

  /**
   * 文法の節の中身（本文のブロックと、正解を除いた確認問題）を返す。節が無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { section_key: sectionKey } = parseRequest(getGrammarSectionPathParamSchema, req.params)

    const result = await service.grammarContent.getGrammarSection(sectionKey, {
      grammarContentRepository: this._grammarContentRepository,
    })
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getGrammarSectionResponseSchema, convertGrammarSectionToResponse(result.value))
    return res.status(200).json(response)
  }
}
