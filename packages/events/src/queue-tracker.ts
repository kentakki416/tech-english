import { randomUUID } from "node:crypto"

import { logger } from "@repo/logger"
import type { JobQueue, TrackEventJobData } from "@repo/queue"

import type { TrackEventInput } from "./types/event"
import type { EventTracker } from "./types/event-tracker"

/**
 * イベントの occurredAt を、ジョブに入れる ISO 8601 の文字列にする。occurredAt が無いか読めない日付（Invalid Date）なら trackedAt を使い、Invalid Date なら error のログに出す
 */
const convertOccurredAtToIsoString = (occurredAt: Date | undefined, trackedAt: Date): string => {
  if (occurredAt === undefined) return trackedAt.toISOString()
  // Invalid Date の toISOString は RangeError を投げ、送出の失敗で呼び出し元まで失敗させるので、送出の時刻に替える。
  // 渡した側の誤りなので、渡した場所がスタックトレースで分かるように、ここで作った Error をログに出す
  if (Number.isNaN(occurredAt.getTime())) {
    logger.error("occurredAt is an invalid date. Using the tracked time instead", new Error("Invalid occurredAt"))
    return trackedAt.toISOString()
  }
  return occurredAt.toISOString()
}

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
   * イベントに eventId を付け、occurredAt の無いイベントと読めない日付のイベントには送出の時刻を入れて、1 つのジョブにまとめて queue に入れる（空の配列なら何もしない）。enqueue は待たずに _pending に持ち、失敗は error のログに出す
   */
  public trackAll(inputs: TrackEventInput[]): void {
    if (inputs.length === 0) return

    const trackedAt = new Date()
    const enqueuePromise = this._queue
      .enqueue({
        events: inputs.map((input) => ({
          eventId: randomUUID(),
          name: input.name,
          occurredAt: convertOccurredAtToIsoString(input.occurredAt, trackedAt),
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
