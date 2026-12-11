import { Request, Response } from "express"

import { getAdminPassagePathParamSchema, getAdminPassageResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageRepository } from "../../../repository"
import * as service from "../../../service"

import { convertAdminPassageDetailToResponse } from "./convert-detail-to-response"

export class AdminPassageDetailController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * admin の問題の詳細（本文・用語集・設問・取得元・読み上げの音声）を返す。問題が無ければ 404 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(getAdminPassagePathParamSchema, req.params)

    const result = await service.adminPassage.getAdminPassageDetail(id, { passageRepository: this._passageRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getAdminPassageResponseSchema, convertAdminPassageDetailToResponse(result.value))
    return res.status(200).json(response)
  }
}
