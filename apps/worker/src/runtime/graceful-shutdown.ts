import type { DataWarehouse } from "@repo/data-warehouse"
import type { DrizzleClient } from "@repo/db"
import { logger } from "@repo/logger"
import { shutdownTelemetry } from "@repo/otel"
import type { JobConsumer, JobCountsRecorder } from "@repo/queue"
import type { Redis } from "@repo/redis"

/**
 * SIGTERM・SIGINT を受けたら、全 queue の consumer を閉じて（処理中のジョブの完了を待つ）ジョブの数の記録を止め、データウェアハウス・DB・Redis を切断し、
 * 溜めたトレース・ログ・メトリクスを送り切って exit 0（待つ間に致命的なエラーが来ていれば exit 1）で終えるように登録する。閉じる・切断するのに失敗したら、送り切ってから exit 1
 */
export const setupGracefulShutdown = (
  deps: {
    consumers: JobConsumer[]
    dataWarehouse: DataWarehouse
    db: DrizzleClient
    jobCountsRecorder: JobCountsRecorder | undefined
    redis: Redis
  },
): void => {
  let isShuttingDown = false
  /**
   * deps を閉じ、溜めたトレース・ログ・メトリクスを送り切って exit する。シグナルを何度受けても 1 回しか動かない
   */
  const shutdown = async (signal: NodeJS.Signals): Promise<void> => {
    if (isShuttingDown) return
    isShuttingDown = true
    logger.warn("worker shutdown initiated", { signal })
    try {
      await Promise.all(deps.consumers.map(async (consumer) => consumer.close()))
      await deps.jobCountsRecorder?.close()
      await Promise.all([
        deps.dataWarehouse.close(),
        deps.db.$disconnect(),
        deps.redis.quit(),
      ])
      logger.info("worker shutdown completed")
      await shutdownTelemetry()
      // 待つ間に致命的なエラーで process.exitCode が 1 になっていれば 1 で終えるよう、引数を渡さない
      process.exit()
    } catch (err) {
      logger.error(
        "worker shutdown failed",
        err instanceof Error ? err : new Error(String(err)),
      )
      await shutdownTelemetry()
      process.exit(1)
    }
  }
  process.on("SIGTERM", (signal) => void shutdown(signal))
  process.on("SIGINT", (signal) => void shutdown(signal))
}
