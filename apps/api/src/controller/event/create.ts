import { Response } from "express"

import { createEventRequestSchema, createEventResponseSchema } from "@repo/api-schema"
import type { EventTracker } from "@repo/events"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { sendError } from "../../lib/send-error"
import { AuthRequest } from "../../middleware/auth"
import * as service from "../../service"

export class EventCreateController {
  constructor(private _deps: { eventTracker: EventTracker }) {}

  /**
   * web から送られた行動イベントを、ログイン中のユーザーのものとして記録に回し、受け付けた件数を返す
   */
  public async execute(req: AuthRequest, res: Response) {
    const userId = req.userId
    // userId が無いのは auth middleware の設定ミスなので、黙って捨てずに throw して 500 にする
    if (userId === undefined) {
      throw new Error("userId is missing. POST /api/events must be behind the auth middleware.")
    }

    const { events } = parseRequest(createEventRequestSchema, req.body)
    // 受け取った時刻は、イベントの時刻を Date に変える前に取る。変えた後に取ると変える間に進んだ分だけ遅れ、受け取った時点で受け付ける範囲の端にあった時刻が範囲の外になるため
    const receivedAt = new Date()

    const result = await service.event.trackClientEvents(
      {
        events: events.map((event) => ({
          name: event.name,
          properties: event.properties,
          reportedOccurredAt: new Date(event.occurredAt),
        })),
        userId,
      },
      { eventTracker: this._deps.eventTracker, now: receivedAt },
    )
    if (!result.ok) {
      return sendError(req, res, result.error)
    }

    const response = parseResponse(createEventResponseSchema, { accepted: result.value })
    return res.status(200).json(response)
  }
}
