import { createDataWarehouse } from "@repo/data-warehouse"
import { createDrizzleClient } from "@repo/db"
import { logger } from "@repo/logger"
import { isTelemetryStarted } from "@repo/otel"
import { createJobCountsRecorder, type QueueConnection } from "@repo/queue"
import { createRedisClient } from "@repo/redis"

import { JOB_COUNTS_RECORD_INTERVAL_MS, QUEUE_NAMES } from "./const/queue"
import { env } from "./env"
import { DataWarehouseEventRepository } from "./repository/data-warehouse"
import { DrizzleSourceCollectionRunRepository } from "./repository/drizzle"
import { createCollectionRuntimeLoader } from "./runtime/collection"
import { setupGracefulShutdown } from "./runtime/graceful-shutdown"
import { startCollectSourceWorker } from "./workers/collect-source-worker"
import { startTrackEventWorker } from "./workers/track-event-worker"

/**
 * DB・Redis・データウェアハウスにつなぎ、collect-source・track-event の queue の worker を起動して、
 * OTel の SDK を起動していれば queue ごとのジョブの数の記録も始め、終了のシグナルで閉じるように登録する
 */
const startWorkers = (): void => {
  const db = createDrizzleClient({
    onError: (error) => {
      logger.error("db idle client error", error)
    },
    replicaUrl: env.DATABASE_REPLICA_URL,
    url: env.DATABASE_URL,
  })
  /**
   * BullMQ の Worker は `maxRetriesPerRequest: null` の Redis 接続が必須
   */
  const redis = createRedisClient({
    onError: (error) => {
      logger.error("redis connection error", error)
    },
    options: { maxRetriesPerRequest: null },
    url: env.REDIS_URL,
  })
  const queueConnection: QueueConnection = { redis, type: "bullmq" }

  /**
   * どのデータウェアハウスを使うかを決めるのはここだけ。
   * Repository 以降は DataWarehouse 抽象にしか依存しない。
   */
  const dataWarehouse = env.DATA_WAREHOUSE_TYPE === "none"
    ? createDataWarehouse({ type: "none" })
    : createDataWarehouse({
      database: env.DATA_WAREHOUSE_DATABASE,
      password: env.DATA_WAREHOUSE_PASSWORD,
      type: "clickhouse",
      url: env.DATA_WAREHOUSE_URL ?? "",
      username: env.DATA_WAREHOUSE_USER,
    })

  const eventRepository = new DataWarehouseEventRepository(dataWarehouse)
  const sourceCollectionRunRepository = new DrizzleSourceCollectionRunRepository(db)

  if (!env.GITHUB_CONTENT_TOKEN) {
    logger.warn("GITHUB_CONTENT_TOKEN is not set; GitHub API is used without authentication (60 req/h)")
  }

  const consumers = [
    startCollectSourceWorker(
      { sourceCollectionRunRepository },
      {
        loadCollectionRuntime: createCollectionRuntimeLoader({
          contactUrl: env.COLLECT_WEB_CONTACT_URL,
          db,
          token: env.GITHUB_CONTENT_TOKEN,
        }),
        now: () => new Date(),
        queueConnection,
      },
      {
        githubToken: env.GITHUB_CONTENT_TOKEN,
        limits: { maxDocuments: env.COLLECT_MAX_DOCUMENTS_PER_SOURCE, maxPassages: env.COLLECT_MAX_PASSAGES_PER_RUN },
      },
    ),
    startTrackEventWorker({ eventRepository }, { queueConnection }, { concurrency: env.WORKER_CONCURRENCY }),
  ]

  /**
   * SDK を起動していないと、記録しても捨てられ、Redis に問い合わせるだけになる
   */
  const jobCountsRecorder = isTelemetryStarted()
    ? createJobCountsRecorder({
      ...queueConnection,
      intervalMs: JOB_COUNTS_RECORD_INTERVAL_MS,
      queueNames: QUEUE_NAMES,
    })
    : undefined

  setupGracefulShutdown({ consumers, dataWarehouse, db, jobCountsRecorder, redis })

  logger.info("worker started", {
    concurrency: env.WORKER_CONCURRENCY,
    dataWarehouseType: env.DATA_WAREHOUSE_TYPE,
    queues: QUEUE_NAMES,
  })
}

startWorkers()
