import { createJobConsumer, type JobConsumer, type QueueConnection, TRACK_EVENT_QUEUE_NAME } from "@repo/queue"

import { trackEvent } from "../jobs/track-event"
import type { EventRepository } from "../repository"

/**
 * track-event の queue のジョブを、concurrency 件まで同時に処理する worker を、queueConnection の実装で起動し、consumer を返す
 */
export const startTrackEventWorker = (
  repo: { eventRepository: EventRepository },
  deps: { queueConnection: QueueConnection },
  options: { concurrency: number },
): JobConsumer =>
  createJobConsumer({
    ...deps.queueConnection,
    concurrency: options.concurrency,
    processor: trackEvent(repo),
    queueName: TRACK_EVENT_QUEUE_NAME,
  })
