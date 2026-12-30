import { Response } from "express"

import { createEventRequestSchema, createEventResponseSchema } from "@repo/api-schema"
import { isReportedOccurredAtWithinRange, resolveEventOccurredAt } from "@repo/domain"
import type { EventTracker } from "@repo/events"
import { logger } from "@repo/logger"

import { parseRequest, parseResponse } from "../../lib/parse-schema"
import { AuthRequest } from "../../middleware/auth"

export class EventCreateController {
  constructor(private _eventTracker: EventTracker) {}

  /**
   * web から送られた行動イベントを、ログイン中のユーザーのものとして、web が申告したイベントの時刻（occurredAt。受け取った時刻から離れすぎていれば受け取った時刻）で記録に回し、受け付けた件数を返す。
   * 受け取った時刻に替えたイベントがあれば、その件数を warn のログに出す
   */
  public async execute(req: AuthRequest, res: Response) {
    const userId = req.userId
    // userId が無いのは auth middleware の設定ミスなので、黙って捨てずに throw して 500 にする
    if (userId === undefined) {
      throw new Error("userId is missing. POST /api/events must be behind the auth middleware.")
    }

    const { events } = parseRequest(createEventRequestSchema, req.body)

    const receivedAt = new Date()
    const outOfRangeOccurredAtCount = events.filter(
      (event) => !isReportedOccurredAtWithinRange(new Date(event.occurredAt), receivedAt),
    ).length
    // 受け取った時刻に替えたイベントは events テーブルで見分けられないので、時計が狂った端末があることをログで分かるようにする
    if (outOfRangeOccurredAtCount > 0) {
      logger.warn("Replaced out-of-range occurredAt with the received time", { count: outOfRangeOccurredAtCount })
    }
    this._eventTracker.trackAll(
      events.map((event) => ({
        name: event.name,
        occurredAt: resolveEventOccurredAt(new Date(event.occurredAt), receivedAt),
        properties: event.properties,
        source: "web" as const,
        userId,
      })),
    )

    const response = parseResponse(createEventResponseSchema, { accepted: events.length })
    return res.status(200).json(response)
  }
}
