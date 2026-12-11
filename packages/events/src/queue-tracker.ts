import { randomUUID } from "node:crypto"

import { logger } from "@repo/logger"
import type { JobQueue, TrackEventJobData } from "@repo/queue"

import type { TrackEventInput } from "./event"
import type { EventTracker } from "./tracker"

export class QueueEventTracker implements EventTracker {
  /**
   * flush() で待つために、送出中の enqueue を持つ。失敗は catch 済みなので reject しない
   */
  private readonly _pending = new Set<Promise<void>>()
  private readonly _queue: JobQueue<TrackEventJobData>

  /**
   * イベントのジョブを queue に入れて送出する tracker を作る
   */
  constructor(queue: JobQueue<TrackEventJobData>) {
    this._queue = queue
  }

  /**
   * 送出中の enqueue がすべて終わるまで待つ。失敗は catch 済みなので reject しない
   */
  public async flush(): Promise<void> {
    await Promise.all(this._pending)
  }

  /**
   * イベントを 1 件、trackAll で queue に入れる
   */
  public track(input: TrackEventInput): void {
    this.trackAll([input])
  }

  /**
   * イベントに eventId と送出の時刻（occurredAt）を付け、1 つのジョブにまとめて queue に入れる。空の配列なら何もしない。
   * enqueue を待たずに戻り、flush で待てるよう送出中の enqueue（_pending）に持つ。enqueue の失敗は error のログに出す
   */
  public trackAll(inputs: TrackEventInput[]): void {
    if (inputs.length === 0) return

    const occurredAt = new Date().toISOString()
    const enqueuePromise = this._queue
      .enqueue({
        events: inputs.map((input) => ({
          eventId: randomUUID(),
          name: input.name,
          occurredAt,
          properties: input.properties ?? {},
          source: input.source,
          userId: input.userId,
        })),
      })
      .catch((err: unknown) => {
        /**
         * 呼び出し元には伝播させないが、ここで落ちたイベントは失われるので
         * error として残す（Redis 障害の検知点になる）。
         */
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
