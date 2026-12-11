import { Request, Response } from "express"

import { deleteSourcePathParamSchema } from "@repo/api-schema"

import { parseRequest } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { SourceCollectionRunRepository, SourceRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminSourceDeleteController {
  constructor(
    private _sourceRepository: SourceRepository,
    private _sourceCollectionRunRepository: SourceCollectionRunRepository,
  ) {}

  /**
   * ソースを、そのソースの問題と解答の記録ごと物理削除し、204 を返す。ソースが無ければ 404、収集中なら 409 を返す
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(deleteSourcePathParamSchema, req.params)

    const result = await service.source.deleteSource(
      id,
      { sourceCollectionRunRepository: this._sourceCollectionRunRepository, sourceRepository: this._sourceRepository },
      { now: new Date() },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    return res.status(204).end()
  }
}
