import { Request, Response } from "express"

import {
  updateAdminPassagePathParamSchema,
  updateAdminPassageRequestSchema,
  updateAdminPassageResponseSchema,
} from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageRepository } from "../../../repository"
import * as service from "../../../service"

import { convertAdminPassageDetailToResponse, convertUpdateAdminPassageRequestToInput } from "./convert-detail-to-response"

export class AdminPassageUpdateController {
  constructor(private _passageRepository: PassageRepository) {}

  /**
   * 下書きの問題の本文・用語集・設問・難易度・制限時間・題名を書き換え、書き換えた後の問題の詳細を返す。下書きでない・挑戦がある問題の設問を足したり消したりしたときは 409、内容が不正なら 400 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(updateAdminPassagePathParamSchema, req.params)
    const data = parseRequest(updateAdminPassageRequestSchema, req.body)

    const result = await service.adminPassage.updateAdminPassage(id, convertUpdateAdminPassageRequestToInput(data), {
      passageRepository: this._passageRepository,
    })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(updateAdminPassageResponseSchema, convertAdminPassageDetailToResponse(result.value))
    return res.status(200).json(response)
  }
}
