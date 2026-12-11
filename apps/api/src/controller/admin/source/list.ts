import { Request, Response } from "express"

import { getSourceListResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { SourceCollectionRunRepository, SourceRepository } from "../../../repository"
import * as service from "../../../service"
import { convertTagToResponse } from "../tag/tag-mapper"

import { convertSourceCollectionRunToResponse } from "./source-mapper"

export class AdminSourceListController {
  constructor(
    private _sourceRepository: SourceRepository,
    private _sourceCollectionRunRepository: SourceCollectionRunRepository,
  ) {}

  /**
   * ソースの一覧を、ソースごとの状態ごとの問題の数と最新の収集の実行の記録と合わせて返す。時間切れの収集の記録は先に failed にする
   */
  public async execute(req: Request, res: Response) {
    const result = await service.source.getSources(
      { sourceCollectionRunRepository: this._sourceCollectionRunRepository, sourceRepository: this._sourceRepository },
      { now: new Date() },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getSourceListResponseSchema, {
      sources: result.value.map(({ latestCollectionRun, passageCounts, source }) => ({
        id: source.id,
        fetch_type: source.fetchType,
        is_enabled: source.isEnabled,
        kind: source.kind,
        last_collected_at: source.lastCollectedAt?.toISOString() ?? null,
        latest_collection_run: latestCollectionRun ? convertSourceCollectionRunToResponse(latestCollectionRun) : null,
        license_spdx: source.licenseSpdx,
        name: source.name,
        passage_counts: passageCounts,
        repository: source.fetchType === "github_repository" ? source.repository : null,
        site_url: source.fetchType === "website" ? source.siteUrl : null,
        tags: source.tags.map(convertTagToResponse),
      })),
    })
    return res.status(200).json(response)
  }
}
