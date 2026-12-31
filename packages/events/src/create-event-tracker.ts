import type { JobQueue, TrackEventJobData } from "@repo/queue"

import { NoopEventTracker } from "./noop-tracker"
import { QueueEventTracker } from "./queue-tracker"
import type { EventTracker } from "./types/event-tracker"

export type EventTrackerConfig =
  | { queue: JobQueue<TrackEventJobData>; type: "queue" }
  | { type: "none" }

/**
 * 設定の type に合わせて、イベントを queue に入れて送出する EventTracker か、イベントを捨てる EventTracker を作る
 */
export const createEventTracker = (config: EventTrackerConfig): EventTracker => {
  switch (config.type) {
  case "queue":
    return new QueueEventTracker(config.queue)
  case "none":
    return new NoopEventTracker()
  }
}
