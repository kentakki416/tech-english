import { createDrizzleClient, type DrizzleClient } from "@repo/db"
import { logger } from "@repo/logger"
import { shutdownTelemetry } from "@repo/otel"

import { env } from "./env"

export type TaskContext = {
  db: DrizzleClient
}

/**
 * 終了コードは慣例の `128 + シグナル番号`（SIGTERM は 15、SIGINT は 2）
 */
const SIGNAL_EXIT_CODES = {
  SIGINT: 130,
  SIGTERM: 143,
} as const satisfies Partial<Record<NodeJS.Signals, number>>

/**
 * DB client を作って task を 1 回実行し、終わったら DB を切断して、溜めたトレース・ログ・メトリクスを送り切ってから exit する。
 * task か DB の切断に失敗したら exit 1、成功したら exit 0 で終える。
 * SIGTERM・SIGINT を受けたら task の完了は待たずに DB を切断し（実行中のクエリ・トランザクションの完了は待つ）、送り切ってから `128 + シグナル番号` で exit する
 */
export const runTask = (name: string, task: (context: TaskContext) => Promise<void>): void => {
  const db = createDrizzleClient({
    onError: (error) => {
      logger.error("db idle client error", error)
    },
    replicaUrl: env.DATABASE_REPLICA_URL,
    url: env.DATABASE_URL,
  })

  let disconnecting: Promise<void> | undefined
  /**
   * DB を切断する。何度呼んでも切断は 1 回だけで、失敗したら error のログを出して終了コードを 1 にする
   */
  const disconnect = async (): Promise<void> => {
    /**
     * pg の Pool.end() は 2 回目の呼び出しを reject するので、1 回目の Promise を使い回す
     */
    disconnecting ??= db.$disconnect().catch((err: unknown) => {
      logger.error(
        "db disconnect failed",
        err instanceof Error ? err : new Error(String(err)),
      )
      process.exitCode = 1
    })
    await disconnecting
  }

  let isInterrupted = false
  /**
   * 中断の warn のログを出し、DB を切断して、溜めたトレース・ログ・メトリクスを送り切ってから、シグナルに対応する終了コードで exit する。
   * シグナルを何度受けても 1 回しか動かない
   */
  const exitOnSignal = async (signal: keyof typeof SIGNAL_EXIT_CODES): Promise<void> => {
    if (isInterrupted) return
    isInterrupted = true
    logger.warn(`${name} interrupted`, { signal })
    await disconnect()
    await shutdownTelemetry()
    process.exit(SIGNAL_EXIT_CODES[signal])
  }
  process.on("SIGTERM", () => void exitOnSignal("SIGTERM"))
  process.on("SIGINT", () => void exitOnSignal("SIGINT"))

  task({ db })
    .finally(disconnect)
    .catch((err: unknown) => {
      /**
       * 中断で DB を切断したために落ちた場合は、task の失敗ではないので error のログを出さない
       */
      if (isInterrupted) return
      logger.error(
        `${name} failed`,
        err instanceof Error ? err : new Error(String(err)),
      )
      process.exitCode = 1
    })
    .then(async () => {
      await shutdownTelemetry()
      /**
       * 中断されたときは、exitOnSignal がシグナルに対応する終了コードで exit する
       */
      if (isInterrupted) return
      /**
       * shutdownTelemetry が待つのを打ち切っても、送っている途中の要求がプロセスを残すので、exit で終える。
       * 引数を渡さず、task か DB の切断に失敗したときに付けた process.exitCode を終了コードにする
       */
      process.exit()
    })
}
