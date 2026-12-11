import { Response } from "express"

import { getAttemptAudioPathParamSchema, getAttemptAudioResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { PassageAudioRepository, ReadingAttemptRepository } from "../../repository"
import * as service from "../../service"

import { convertAttemptAudioToResponse } from "./mapper"

export class AttemptAudioController {
  constructor(
    private _passageAudioRepository: PassageAudioRepository,
    private _readingAttemptRepository: ReadingAttemptRepository,
    private _audioPublicUrlBase: string | null,
  ) {}

  /**
   * 自分の挑戦の問題の読み上げの音声（段落ごとの mp3 の URL と単語の時刻）を返す。音声ができていなければ状態だけを返す。他人の挑戦・無い ID は 404 を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const { id } = parseRequest(getAttemptAudioPathParamSchema, req.params)

    const result = await service.attempt.getAttemptAudio(
      { attemptId: id, userId: req.userId! },
      { passageAudioRepository: this._passageAudioRepository, readingAttemptRepository: this._readingAttemptRepository },
      { audioPublicUrlBase: this._audioPublicUrlBase },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getAttemptAudioResponseSchema, convertAttemptAudioToResponse(result.value))
    return res.status(200).json(response)
  }
}
