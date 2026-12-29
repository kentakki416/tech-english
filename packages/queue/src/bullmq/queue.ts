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
   * queueName の BullMQ の Queue を作る（3 回まで間隔を指数的に空けてリトライし、完了・失敗したジョブは期限で消す）。
   * 積むジョブには、積んだときのトレースの文脈を入れる。Queue の error をログに出すリスナも登録する
   */
  constructor(redis: Redis, queueName: string) {
    this._queue = new Queue<T>(queueName, {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: { delay: 5000, type: "exponential" },
        removeOnComplete: { age: 3600, count: 1000 },
        removeOnFail: { age: 86400 },
      },
      telemetry: createBullMQTelemetry(),
    })
    /**
     * BullMQ の Queue は EventEmitter で、Redis 接続障害時に `error` を emit する。
     * リスナが無いと Node の規約で throw され producer プロセスが落ちるため、
     * ログ出力のリスナを必ず登録する。
     */
    this._queue.on("error", (error) => {
      logger.error(
        "[queue] producer error",
        error instanceof Error ? error : new Error(String(error)),
        { queueName },
      )
    })
  }

  /**
   * ジョブを BullMQ の Queue に add する。delayMs は delay、jobId は BullMQ の jobId に渡す
   */
  public async enqueue(data: T, options?: EnqueueOptions): Promise<void> {
    /**
     * BullMQ の `Queue.add` は、名前と data の型を `Queue<T>` の `T` が `Job` 型かどうかで決める
     * 条件型（`ExtractNameType<T,...>` / `ExtractDataType<T,...>`）で受けるが、ここでは generic な `T` を
     * そのまま受ける queue 抽象越しなので型が決まらない。`never` キャストで通す（実行時挙動は変わらない）。
     */
    await this._queue.add(
      this._queue.name as never,
      data as never,
      {
        delay: options?.delayMs,
        jobId: options?.jobId,
      },
    )
  }

  /**
   * BullMQ の Queue の接続を閉じる
   */
  public async close(): Promise<void> {
    await this._queue.close()
  }
}

/**
 * ジョブの失敗がもうリトライされない「終局」かを判定する。failed の時点の試行回数（attemptsMade）が上限に届いたか、
 * ハンドラが UnrecoverableError を投げたなら true
 */
const isTerminalJobFailure = (params: {
  attemptsMade: number
  error: Error
  maxAttempts: number
}): boolean =>
  /**
   * `attemptsMade` は **`failed` イベントの発火時点で既に加算済み**（1 オリジン）。
   * JobProcessor に渡る `attemptsMade` は初回実行時 0 なので混同しないこと。
   * ここで `+1` すると最終失敗を 1 回早く error にしてしまう。
   */
  params.attemptsMade >= params.maxAttempts
  /**
   * 試行回数だけでは判定できない終局もある。ハンドラが `UnrecoverableError` を
   * 投げた場合、BullMQ は `attempts` の上限を待たず即 failed set に移すため、
   * 回数だけで見ると初回失敗が「リトライされる」に誤判定される。
   */
  || params.error instanceof UnrecoverableError

/**
 * queueName のジョブを processor で処理する BullMQ の Worker を起動し、止めるための JobConsumer を返す。
 * ジョブを積んだときのトレースを親にして処理の span を作り、processor が throw したらその span をエラーにする。
 * Worker の error・ジョブの失敗（終局は error、リトライされるものは warn）・完了をログに出す。
 * 渡す Redis は `maxRetriesPerRequest: null` が必須（BullMQ の要件）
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
        /**
         * BullMQ は失敗したジョブの span に例外を記録するだけで、span の状態を ERROR にしない。
         * ERROR でないと、送り先でエラーのトレースとして数えられず、状態でエラーのトレースを残す間引きでも捨てられる。
         * エラーのメッセージは BullMQ が記録する例外に入っているので、状態には付けない
         */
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

  /**
   * Queue と同じく `error` リスナを登録する。無いと、日常的に起こる Redis の瞬断で常駐の worker プロセスが落ちる
   */
  worker.on("error", (err) => {
    logger.error(
      "[queue] worker error",
      err instanceof Error ? err : new Error(String(err)),
      { queueName: options.queueName },
    )
  })

  /**
   * 失敗は「まだリトライされる」ものと「終局」に分ける。
   *
   * 前者は backoff 後に自動回復しうるので warn に留める。後者だけが
   * 「データが失われうる」状態なので error にして、アラートの対象を絞る。
   * 最終失敗したジョブは removeOnFail の期間だけ failed セットに残るため、
   * 気付ければ再投入して救済できる。
   */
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
    /**
     * 新規取得を止め、処理中のジョブが終わるのを待って Worker を閉じる
     */
    close: async (): Promise<void> => {
      await worker.close()
    },
  }
}

export const forTesting = { isTerminalJobFailure }
