import { Request, Response } from "express"

import { getSourcePathParamSchema, getSourceResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { SourceCollectionRunRepository, SourceRepository } from "../../../repository"
import * as service from "../../../service"

import { convertSourceCollectionRunToResponse, convertSourceToResponse } from "./source-mapper"

export class AdminSourceDetailController {
  constructor(
    private _sourceRepository: SourceRepository,
    private _sourceCollectionRunRepository: SourceCollectionRunRepository,
  ) {}

  /**
   * ソースの詳細を、状態ごとの問題の数と最新の収集の実行の記録と合わせて返す。ソースが無ければ 404 を返す。時間切れの収集の記録は先に failed にする
   */
  public async execute(req: Request, res: Response) {
    const { id } = parseRequest(getSourcePathParamSchema, req.params)

    const result = await service.source.getSourceById(
      id,
      { sourceCollectionRunRepository: this._sourceCollectionRunRepository, sourceRepository: this._sourceRepository },
      { now: new Date() },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { latestCollectionRun } = result.value
    const response = parseResponse(getSourceResponseSchema, {
      latest_collection_run: latestCollectionRun ? convertSourceCollectionRunToResponse(latestCollectionRun) : null,
      passage_counts: result.value.passageCounts,
      source: convertSourceToResponse(result.value.source),
    })
    return res.status(200).json(response)
  }
}
