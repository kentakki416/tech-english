import { Request, Response } from "express"

import { suggestSourceQueryStringSchema, suggestSourceResponseSchema } from "@repo/api-schema"

import type { IGitHubRepositoryClient } from "../../../client/github-repository"
import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import * as service from "../../../service"
import type { SourceWritePolicy } from "../../../service/source-service"

import { convertSourceSuggestionToResponse } from "./source-mapper"

export class AdminSourceSuggestController {
  constructor(
    private _githubRepositoryClient: IGitHubRepositoryClient,
    private _policy: SourceWritePolicy,
  ) {}

  /**
   * 登録の画面で入力した URL から、ソースの登録のフォームの初期値（GitHub なら default branch とライセンス）を返す。登録の検証はせず、URL を読めなければ理由のコードを付けた 400 を返す
   */
  public async execute(req: Request, res: Response) {
    const { fetch_type: fetchType, url } = parseRequest(suggestSourceQueryStringSchema, req.query)

    const result = await service.source.suggestSourceFromUrl(
      { fetchType, url },
      { githubRepositoryClient: this._githubRepositoryClient },
      this._policy,
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(suggestSourceResponseSchema, convertSourceSuggestionToResponse(result.value))
    return res.status(200).json(response)
  }
}
