import { Request, Response } from "express"

import { retryAdminPassageAudioPathParamSchema, retryAdminPassageAudioResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { PassageAudioRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminPassageRetryAudioController {
  constructor(private _passageAudioRepository: PassageAudioRepository) {}

  /**
   * 作るのに失敗した（failed）読み上げの音声を pending に戻し、生成タスクに作り直させる。問題が無ければ 404、音声が failed でなければ 409 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(retryAdminPassageAudioPathParamSchema, req.params)

    const result = await service.adminPassage.retryAdminPassageAudio(id, { passageAudioRepository: this._passageAudioRepository })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(retryAdminPassageAudioResponseSchema, {
      passage_id: result.value.passageId,
      status: result.value.status,
    })
    return res.status(200).json(response)
  }
}
