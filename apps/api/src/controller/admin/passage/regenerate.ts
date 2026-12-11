import { Request, Response } from "express"

import { regenerateAdminPassagePathParamSchema, regenerateAdminPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminPassageRegenerateController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * 生成済みで公開中でない問題（下書き・却下・生成の失敗）の生成した内容を消して、生成待ち（collected）に戻す。挑戦がある問題は 409 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(regenerateAdminPassagePathParamSchema, req.params)

    const result = await service.adminPassage.regenerateAdminPassage(id, { passageRepository: this._passageRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(regenerateAdminPassageResponseSchema, result.value)
    return res.status(200).json(response)
  }
}
