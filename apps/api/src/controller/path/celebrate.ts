import { Response } from "express"

import { acknowledgePathCelebrationsRequestSchema } from "@repo/api-schema"

import { parseRequest } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import { LearningPathRepository } from "../../repository"
import * as service from "../../service"

export class PathCelebrateController {
  constructor(private _learningPathRepository: LearningPathRepository) {}

  public async execute(req: AuthRequest, res: Response) {
    const body = parseRequest(acknowledgePathCelebrationsRequestSchema, req.body)

    const result = await service.learningPath.acknowledgePathCelebrations(
      req.userId!,
      body.tile_keys,
      { learningPathRepository: this._learningPathRepository },
      { now: new Date() },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(204).send()
  }
}
