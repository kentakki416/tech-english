import { Request, Response } from "express"

import { restoreAdminPassagePathParamSchema, restoreAdminPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminPassageRestoreController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * 却下した問題の却下を取り消し、戻した後の状態を返す。却下されていなければ 409 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(restoreAdminPassagePathParamSchema, req.params)

    const result = await service.adminPassage.restoreAdminPassage(id, { passageRepository: this._passageRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(restoreAdminPassageResponseSchema, result.value)
    return res.status(200).json(response)
  }
}
