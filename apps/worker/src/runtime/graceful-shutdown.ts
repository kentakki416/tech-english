import type { DataWarehouse } from "@repo/data-warehouse"
import type { DrizzleClient } from "@repo/db"
import { logger } from "@repo/logger"
import type { JobConsumer } from "@repo/queue"
import type { Redis } from "@repo/redis"

export type ShutdownDeps = {
  consumers: JobConsumer[]
  dataWarehouse: DataWarehouse
  db: DrizzleClient
  redis: Redis
}

/**
 * SIGTERM・SIGINT を受けたら、全 queue の consumer を閉じて（処理中のジョブの完了を待つ）データウェアハウス・DB・Redis を切断し、
 * exit 0 で終えるように登録する。閉じる・切断するのに失敗したら exit 1
 */
export const setupGracefulShutdown = (deps: ShutdownDeps): void => {
  let isShuttingDown = false
  /**
   * consumer を閉じて接続を切り、exit する。シグナルを何度受けても 1 回しか動かない
   */
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (isShuttingDown) return
    isShuttingDown = true
    logger.warn("worker shutdown initiated", { signal })
    try {
      /**
       * ECS は SIGTERM から `stop_timeout_seconds` 以内に終了しないと SIGKILL を送るので、
       * 1 ジョブの最大処理時間がこの値を超えないようにする。超えて止められたジョブは
       * BullMQ の stalled 検出で別の worker がもう一度実行する（ジョブが冪等なら問題ない）。
       */
      await Promise.all(deps.consumers.map(async (consumer) => consumer.close()))
      await Promise.all([
        deps.dataWarehouse.close(),
        deps.db.$disconnect(),
        deps.redis.quit(),
      ])
      logger.info("worker shutdown completed")
      process.exit(0)
    } catch (err) {
      logger.error(
        "worker shutdown failed",
        err instanceof Error ? err : new Error(String(err)),
      )
      process.exit(1)
    }
  }
  process.on("SIGTERM", (signal) => void shutdown(signal))
  process.on("SIGINT", (signal) => void shutdown(signal))
}
