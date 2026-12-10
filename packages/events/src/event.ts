import type { EventName } from "@repo/domain"

/**
 * クライアントの自己申告ではなく、server 側で判定した値を入れる
 */
export type EventSource = "admin" | "api" | "mobile" | "web"

/**
 * eventId / occurredAt は EventTracker の実装が入れるので、ここには持たない
 */
export type TrackEventInput = {
  name: EventName
  properties?: Record<string, number | string>
  source: EventSource
  userId: number
}
