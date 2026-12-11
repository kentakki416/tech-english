import { Request, Response } from "express"

import { createEventRequestSchema, createEventResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { findUserId } from "../../lib/find-user-id"
import { parseRequest, parseResponse } from "../../lib/parse-schema"

export class EventCreateController {
  constructor(private _eventTracker: EventTracker) {}

  /**
   * web から送られた行動イベントを、ログイン中のユーザーのものとして記録に回し、受け付けた件数を返す
   */
  public async execute(req: Request, res: Response) {
    const userId = findUserId(req)
    /**
     * userId が無いのは middleware の設定ミスなので、黙って捨てずに throw して想定外例外ハンドラに 500 を返させる
     */
    if (userId === undefined) {
      throw new Error("userId is missing. POST /api/events must be behind the auth middleware.")
    }

    const { events } = parseRequest(createEventRequestSchema, req.body)

    this._eventTracker.trackAll(
      events.map((event) => ({
        name: event.name,
        properties: event.properties,
        source: "web" as const,
        userId,
      })),
    )

    const response = parseResponse(createEventResponseSchema, { accepted: events.length })
    return res.status(200).json(response)
  }
}
