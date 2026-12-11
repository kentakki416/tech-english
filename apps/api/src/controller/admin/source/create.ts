import { Request, Response } from "express"

import { createSourceRequestSchema, createSourceResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { SourceRepository, TagRepository } from "../../../repository"
import * as service from "../../../service"
import type { SourceWritePolicy } from "../../../service/source-service"

import { convertCreateSourceRequestToInput, convertSourceToResponse } from "./source-mapper"

export class AdminSourceCreateController {
  constructor(
    private _sourceRepository: SourceRepository,
    private _tagRepository: TagRepository,
    private _policy: SourceWritePolicy,
  ) {}

  /**
   * ソースを登録し、登録したソースを 201 で返す。同じ取得元があれば 409、無いタグを指定したか、許されていないサイトのソースなら 400 を返す
   */
  public async execute(req: Request, res: Response) {
    const data = parseRequest(createSourceRequestSchema, req.body)

    const result = await service.source.createSource(
      convertCreateSourceRequestToInput(data),
      { sourceRepository: this._sourceRepository, tagRepository: this._tagRepository },
      this._policy,
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createSourceResponseSchema, convertSourceToResponse(result.value))
    return res.status(201).json(response)
  }
}
