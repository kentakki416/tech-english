import { randomUUID } from "node:crypto"

import { logger } from "@repo/logger"
import type { JobQueue, TrackEventJobData } from "@repo/queue"

import type { TrackEventInput } from "./types/event"
import type { EventTracker } from "./types/event-tracker"

/**
 * イベントのジョブを queue に入れて送出する EventTracker
 */
export class QueueEventTracker implements EventTracker {
  /**
   * flush() で待つために、送出中の enqueue を持つ。失敗は catch 済みなので reject しない
   */
  private readonly _pending = new Set<Promise<void>>()
  private readonly _queue: JobQueue<TrackEventJobData>

  constructor(queue: JobQueue<TrackEventJobData>) {
    this._queue = queue
  }

  public async flush(): Promise<void> {
    await Promise.all(this._pending)
  }

  public track(input: TrackEventInput): void {
    this.trackAll([input])
  }

  /**
   * イベントに eventId を付け、occurredAt の無いイベントには送出の時刻を入れて、1 つのジョブにまとめて queue に入れる（空の配列なら何もしない）。enqueue は待たずに _pending に持ち、失敗は error のログに出す
   */
  public trackAll(inputs: TrackEventInput[]): void {
    if (inputs.length === 0) return

    const trackedAt = new Date()
    const enqueuePromise = this._queue
      .enqueue({
        events: inputs.map((input) => ({
          eventId: randomUUID(),
          name: input.name,
          occurredAt: (input.occurredAt ?? trackedAt).toISOString(),
          properties: input.properties ?? {},
          source: input.source,
          userId: input.userId,
        })),
      })
      .catch((err: unknown) => {
        logger.error(
          "failed to enqueue events",
          err instanceof Error ? err : new Error(String(err)),
          { count: inputs.length },
        )
      })
    this._pending.add(enqueuePromise)
    void enqueuePromise.finally(() => this._pending.delete(enqueuePromise))
  }
}
