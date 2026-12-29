import { Request, Response } from "express"

import { previewUrlImportRequestSchema, previewUrlImportResponseSchema } from "@repo/api-schema"

import type { IPageFetcher } from "../../../client/page-fetcher"
import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { SourceRepository, UrlImportPageCacheRepository, UrlImportRepository } from "../../../repository"
import * as service from "../../../service"

export class AdminUrlImportPreviewController {
  constructor(
    private _repo: {
      sourceRepository: SourceRepository
      urlImportPageCacheRepository: UrlImportPageCacheRepository
      urlImportRepository: UrlImportRepository
    },
    private _deps: { pageFetcher: IPageFetcher },
  ) {}

  /**
   * URL のページを取得して本文候補に切り分け、候補ごとの扱い（新しい・同じ内容の問題がある・候補にならない理由など）と、ページ・ソースの情報を返す。DB には書かない
   */
  public async execute(req: Request, res: Response) {
    const { url } = parseRequest(previewUrlImportRequestSchema, req.body)

    const result = await service.urlImport.previewUrlImport(url, this._repo, { ...this._deps, now: new Date() })

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const { chunks, page, source } = result.value
    const response = parseResponse(previewUrlImportResponseSchema, {
      chunks: chunks.map((chunk) => ({
        excerpt: chunk.excerpt,
        reject_reasons: chunk.rejectReasons,
        same_content_passage: chunk.sameContentPassage,
        status: chunk.status,
        title: chunk.title,
        word_count: chunk.wordCount,
      })),
      page: { path: page.path, title: page.title, url: page.normalizedUrl, word_count: page.wordCount },
      source: { id: source.id, license_spdx: source.licenseSpdx, name: source.name },
    })
    return res.status(200).json(response)
  }
}
