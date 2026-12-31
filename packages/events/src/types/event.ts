import type { EventName } from "@repo/domain"

/**
 * イベントが起きた app。クライアントの自己申告ではなく、server 側で決めた値を入れる
 */
export type EventSource = "admin" | "api" | "mobile" | "web"

/**
 * EventTracker に渡すイベント 1 件。eventId は EventTracker の実装が付ける
 */
export type TrackEventInput = {
  name: EventName
  /**
   * イベントが起きた時刻。省略すると、EventTracker の実装が送出の時刻を入れる
   */
  occurredAt?: Date
  properties?: Record<string, number | string>
  source: EventSource
  userId: number
}
