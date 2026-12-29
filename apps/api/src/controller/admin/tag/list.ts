import { Request, Response } from "express"

import { getTagListResponseSchema } from "@repo/api-schema"

import { parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { TagRepository } from "../../../repository"
import * as service from "../../../service"

import { convertTagWithSourceCountToResponse } from "./tag-mapper"

export class AdminTagListController {
  constructor(private _repo: { tagRepository: TagRepository }) {}

  /**
   * タグの一覧を、タグごとに付いているソースの数と合わせて返す
   */
  public async execute(req: Request, res: Response) {
    const result = await service.tag.getTags(this._repo)

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(getTagListResponseSchema, {
      tags: result.value.map(convertTagWithSourceCountToResponse),
    })
    return res.status(200).json(response)
  }
}
