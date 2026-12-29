import { Queue } from "bullmq"

import { convertErrorToMessage } from "@repo/errors"
import { logger } from "@repo/logger"
import type { Redis } from "@repo/redis"

import { createBullMQTelemetry } from "./telemetry"

export type JobCountsRecorder = {
  /**
   * ジョブの数の記録を止める
   */
  close(): Promise<void>
}

/**
 * queueNames の各 queue のジョブの数を状態（waiting・active・failed など）ごとに、intervalMs ごとにメトリクス（`bullmq.queue.jobs`）として記録し始め、
 * 止めるための JobCountsRecorder を返す。記録に失敗した queue は warn のログを出して、次の回にもう一度記録する
 */
export const startJobCountsRecorder = (
  redis: Redis,
  options: { intervalMs: number; queueNames: readonly string[] },
): JobCountsRecorder => {
  const queues = options.queueNames.map((queueName) => {
    const queue = new Queue(queueName, {
      connection: redis,
      telemetry: createBullMQTelemetry(),
    })
    /**
     * BullMQJobQueue と同じく、リスナが無いと Redis の瞬断で worker のプロセスが落ちる
     */
    queue.on("error", (error) => {
      logger.error(
        "[queue] job counts recorder error",
        error instanceof Error ? error : new Error(String(error)),
        { queueName },
      )
    })
    return queue
  })

  let isClosed = false
  let timer: NodeJS.Timeout | undefined
  let recording: Promise<void> = Promise.resolve()

  /**
   * すべての queue のジョブの数を 1 回記録する。失敗しても reject しない
   */
  const recordJobCounts = async (): Promise<void> => {
    await Promise.all(queues.map(async (queue) => {
      try {
        await queue.recordJobCountsMetric()
      } catch (err) {
        logger.warn("[queue] failed to record job counts", {
          queueName: queue.name,
          reason: convertErrorToMessage(err),
        })
      }
    }))
  }

  /**
   * intervalMs 後に 1 回記録し、終わったら次を予約する。Redis が遅くても、前の回が終わる前に次の回を始めない
   */
  const scheduleNextRecording = (): void => {
    timer = setTimeout(() => {
      recording = recordJobCounts().then(() => {
        if (!isClosed) scheduleNextRecording()
      })
    }, options.intervalMs)
  }

  scheduleNextRecording()

  return {
    /**
     * 次の回の予約を取り消し、記録の途中ならその完了を待ってから、記録に使う Queue を閉じる
     */
    close: async (): Promise<void> => {
      isClosed = true
      clearTimeout(timer)
      await recording
      await Promise.all(queues.map(async (queue) => queue.close()))
    },
  }
}
