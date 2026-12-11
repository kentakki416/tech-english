import { type JobConsumer, startBullMQWorker, TRACK_EVENT_QUEUE_NAME } from "@repo/queue"
import type { Redis } from "@repo/redis"

import { trackEvent } from "../jobs/track-event"
import type { EventRepository } from "../repository"

export type StartTrackEventWorkerArgs = {
  concurrency: number
  eventRepository: EventRepository
  redis: Redis
}

/**
 * track-event の queue のジョブを、concurrency 件まで同時に処理する BullMQ の worker を起動し、consumer を返す
 */
export const startTrackEventWorker = (
  args: StartTrackEventWorkerArgs,
): JobConsumer =>
  startBullMQWorker(args.redis, {
    concurrency: args.concurrency,
    processor: trackEvent({ eventRepository: args.eventRepository }),
    queueName: TRACK_EVENT_QUEUE_NAME,
  })
