export const TRACK_EVENT_QUEUE_NAME = "track-event"

export type TrackEventJobData = {
  events: TrackEventJobItem[]
}

export type TrackEventJobItem = {
  /**
   * 積む側で採番する。worker で採番すると、同じジョブが再実行されるたびに別の ID になり、ClickHouse で重複を畳めない
   */
  eventId: string
  name: string
  occurredAt: string
  properties: Record<string, number | string>
  source: string
  userId: number
}
