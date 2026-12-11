import { Queue, UnrecoverableError, Worker } from "bullmq"

import { logger } from "@repo/logger"
import type { Redis } from "@repo/redis"

import type {
  EnqueueOptions,
  JobConsumer,
  JobQueue,
  StartWorkerOptions,
} from "./types"

export class BullMQJobQueue<T> implements JobQueue<T> {
  private _queue: Queue<T>

  /**
   * queueName の BullMQ の Queue を作る（3 回まで間隔を指数的に空けてリトライし、完了・失敗したジョブは期限で消す）。
   * Queue の error をログに出すリスナも登録する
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
     * BullMQ 5.x の `Queue.add` は jobName / data を discriminated union で絞る
     * 高度な generic (`ExtractNameType<T,...>` / `ExtractDataType<T,...>`) を
     * 要求するが、ここでは generic な `T` をそのまま受ける queue 抽象越しなので
     * 型推論が決まらない。`never` キャストで通す（実行時挙動は変わらない）。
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
 * Worker の error・ジョブの失敗（終局は error、リトライされるものは warn）・完了をログに出す。
 * 渡す Redis は `maxRetriesPerRequest: null` が必須（BullMQ 5.x の要件）
 */
export const startBullMQWorker = <T>(
  redis: Redis,
  options: StartWorkerOptions<T>,
): JobConsumer => {
  const worker = new Worker<T>(
    options.queueName,
    async (job) => {
      await options.processor({
        attemptsMade: job.attemptsMade,
        data: job.data,
        id: job.id ?? "",
      })
    },
    {
      concurrency: options.concurrency ?? 1,
      connection: redis,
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
