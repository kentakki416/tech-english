import { Response } from "express"

import { lookupDictionaryQueryStringSchema, lookupDictionaryResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { DictionaryRepository } from "../../repository"
import * as service from "../../service"

export class DictionaryLookupController {
  constructor(private _dictionaryRepository: DictionaryRepository) {}

  /**
   * 英単語を辞書で引き、見つかった見出し語と日本語の意味（全文と短い意味）を返す。活用形・ハイフンでつないだ語は元の形の候補も順に引き、どれも無ければ 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { word } = parseRequest(lookupDictionaryQueryStringSchema, req.query)

    const result = await service.dictionary.lookupWord({ word }, { dictionaryRepository: this._dictionaryRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(lookupDictionaryResponseSchema, {
      headword: result.value.headword,
      meaning_ja: result.value.meaningJa,
      short_meaning_ja: result.value.shortMeaningJa,
    })
    return res.status(200).json(response)
  }
}
