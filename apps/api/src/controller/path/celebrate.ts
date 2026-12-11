import { Response } from "express"

import { acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningPathRepository } from "../../repository"
import * as service from "../../service"

export class PathCelebrateController {
  constructor(
    private _learningPathRepository: LearningPathRepository,
    private _eventTracker: EventTracker,
  ) {}

  /**
   * 学習パスの埋めたマスの演出を見たことを記録し、記録したマスごとに path_celebration_viewed のイベントを送って 204 を返す。演出済み・知らない・埋まっていないマスのキーは無視する
   */
  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(acknowledgePathCelebrationsRequestSchema, req.body)

    const result = await service.learningPath.acknowledgePathCelebrations(
      req.userId!,
      body.tile_keys,
      { learningPathRepository: this._learningPathRepository },
      { eventTracker: this._eventTracker, now: new Date() },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(204).send()
  }
}
