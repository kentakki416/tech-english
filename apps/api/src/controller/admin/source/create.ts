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
    private _repo: { sourceRepository: SourceRepository; tagRepository: TagRepository },
    private _deps: { sourceWritePolicy: SourceWritePolicy },
  ) {}

  /**
   * ソースを登録し、登録したソースを 201 で返す。同じ取得元があれば 409、無いタグを指定したか、許されていないサイトのソースなら 400 を返す
   */
  public async execute(req: Request, res: Response) {
    const data = parseRequest(createSourceRequestSchema, req.body)

    const result = await service.source.createSource(convertCreateSourceRequestToInput(data), this._repo, this._deps)

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createSourceResponseSchema, convertSourceToResponse(result.value))
    return res.status(201).json(response)
  }
}
