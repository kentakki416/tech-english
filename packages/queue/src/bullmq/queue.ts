import { SpanStatusCode, trace } from "@opentelemetry/api"
import { Queue, UnrecoverableError, Worker } from "bullmq"

import { logger } from "@repo/logger"
import type { Redis } from "@repo/redis"

import type { JobConsumer, StartWorkerOptions } from "../types/job-consumer"
import type { EnqueueOptions, JobQueue } from "../types/job-queue"

import { createBullMQTelemetry } from "./telemetry"

export class BullMQJobQueue<T> implements JobQueue<T> {
  private _queue: Queue<T>

  /**
   * queueName の BullMQ の Queue を作る。積むジョブには、積んだときのトレースの文脈を入れる
   */
  constructor(redis: Redis, queueName: string) {
    this._queue = new Queue<T>(queueName, {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: { delay: 5000, type: "exponential" },
        removeOnComplete: { age: 3600, count: 1000 },
        // もうリトライされない失敗のジョブを 1 日残し、その間に気づけば再投入できるようにする
        removeOnFail: { age: 86400 },
      },
      telemetry: createBullMQTelemetry(),
    })
    this._queue.on("error", (error) => {
      logger.error(
        "[queue] producer error",
        error instanceof Error ? error : new Error(String(error)),
        { queueName },
      )
    })
  }

  public async enqueue(data: T, options?: EnqueueOptions): Promise<void> {
    // Queue.add の名前と data の型は T が Job かどうかで決まる条件型で、generic の T のままでは決まらないので never にキャストする
    await this._queue.add(
      this._queue.name as never,
      data as never,
      {
        delay: options?.delayMs,
        jobId: options?.jobId,
      },
    )
  }

  public async close(): Promise<void> {
    await this._queue.close()
  }
}

/**
 * 失敗したジョブが、もうリトライされないかを返す。試行回数を使い切ったか、UnrecoverableError で失敗したときに true
 */
const isTerminalJobFailure = (params: {
  attemptsMade: number
  error: Error
  maxAttempts: number
}): boolean =>
  // failed イベントの attemptsMade は、失敗した回を数えた後の値
  params.attemptsMade >= params.maxAttempts
  // UnrecoverableError は、試行回数が残っていてもリトライされない
  || params.error instanceof UnrecoverableError

/**
 * queueName のジョブを processor で処理する BullMQ の Worker を起動し、止めるための JobConsumer を返す。
 * ジョブを積んだときのトレースを親にして処理の span を作り、processor が throw したらその span をエラーにし、Worker の error・ジョブの失敗（もうリトライされない失敗は error、まだリトライされる失敗は warn）・完了をログに出す
 */
export const startBullMQWorker = <T>(
  redis: Redis,
  options: StartWorkerOptions<T>,
): JobConsumer => {
  const worker = new Worker<T>(
    options.queueName,
    async (job) => {
      try {
        await options.processor({
          attemptsMade: job.attemptsMade,
          data: job.data,
          id: job.id ?? "",
        })
      } catch (err) {
        // ERROR にしないと、エラーのトレースとして数えられず、エラーのトレースを残す間引きでも捨てられる（BullMQ は span に例外を記録するだけで、状態を変えない）。
        // メッセージは BullMQ が記録する例外に入っているので、状態には付けない
        trace.getActiveSpan()?.setStatus({ code: SpanStatusCode.ERROR })
        throw err
      }
    },
    {
      concurrency: options.concurrency ?? 1,
      connection: redis,
      telemetry: createBullMQTelemetry(),
    },
  )

  worker.on("error", (err) => {
    logger.error(
      "[queue] worker error",
      err instanceof Error ? err : new Error(String(err)),
      { queueName: options.queueName },
    )
  })

  // まだリトライされる失敗は warn、もうリトライされない失敗だけを error にして、アラートの対象を絞る
  worker.on("failed", (job, err) => {
    const error = err instanceof Error ? err : new Error(String(err))
    const attemptsMade = job?.attemptsMade ?? 0
    const maxAttempts = job?.opts.attempts ?? 1
    const metadata = {
      attemptsMade,
      jobId: job?.id,
      maxAttempts,
      queueName: options.queueName,
    }

    if (isTerminalJobFailure({ attemptsMade, error, maxAttempts })) {
      logger.error("[queue] job failed permanently", error, metadata)
      return
    }
    logger.warn("[queue] job failed, will retry", { ...metadata, reason: error.message })
  })

  worker.on("completed", (job) => {
    logger.debug("[queue] job completed", {
      jobId: job.id,
      queueName: options.queueName,
    })
  })

  return {
    close: async (): Promise<void> => {
      await worker.close()
    },
  }
}

export const forTesting = { isTerminalJobFailure }
