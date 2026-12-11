import { Request, Response } from "express"

import { createMemoRequestSchema, createMemoResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { findUserId } from "../../lib/find-user-id"
import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { MemoRepository } from "../../repository"
import * as service from "../../service"

export class MemoCreateController {
  constructor(
    private _memoRepository: MemoRepository,
    private _eventTracker: EventTracker,
  ) {}

  /**
   * メモを作り、作ったメモを 201 で返す。ログイン中なら memo_created のイベントを記録する
   */
  public async execute(req: Request, res: Response) {
    const userId = findUserId(req)
    const data = parseRequest(createMemoRequestSchema, req.body)

    const result = await service.memo.createMemo(
      data, { memoRepository: this._memoRepository },
      { eventTracker: this._eventTracker, userId },
    )

    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createMemoResponseSchema, {
      body: result.value.body,
      created_at: result.value.createdAt.toISOString(),
      id: result.value.id,
      title: result.value.title,
      updated_at: result.value.updatedAt.toISOString(),
    })
    return res.status(201).json(response)
  }
}
