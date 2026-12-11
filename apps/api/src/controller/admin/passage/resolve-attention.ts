import { Request, Response } from "express"

import {
  resolveAdminPassageAttentionPathParamSchema,
  resolveAdminPassageAttentionResponseSchema,
} from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminPassageResolveAttentionController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * 問題の要確認の印と理由を外し、外した後の要確認の状態を返す。問題が無ければ 404 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(resolveAdminPassageAttentionPathParamSchema, req.params)

    const result = await service.adminPassage.resolveAdminPassageAttention(id, { passageRepository: this._passageRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(resolveAdminPassageAttentionResponseSchema, {
      id: result.value.id,
      attention_reasons: result.value.attentionReasons,
      needs_attention: result.value.needsAttention,
    })
    return res.status(200).json(response)
  }
}
