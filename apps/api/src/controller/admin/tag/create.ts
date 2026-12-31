import { Request, Response } from "express"

import { createTagRequestSchema, createTagResponseSchema } from "@repo/api-schema"

import { parseRequest, parseResponse } from "../../../lib/parse-schema"
import { sendError } from "../../../lib/send-error"
import { TagRepository } from "../../../repository"
import * as service from "../../../service"

import { convertTagToResponse } from "./tag-mapper"

export class AdminTagCreateController {
  constructor(private _repo: { tagRepository: TagRepository }) {}

  /**
   * タグを作り（色が送られなければ、使っているタグがいちばん少ない色にする）、作ったタグを 201 で返す。同じ名前（大文字小文字を区別しない）があれば 409 を返す
   */
  public async execute(req: Request, res: Response) {
    const data = parseRequest(createTagRequestSchema, req.body)

    const result = await service.tag.createTag({ color: data.color ?? null, name: data.name }, this._repo)

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createTagResponseSchema, convertTagToResponse(result.value))
    return res.status(201).json(response)
  }
}
