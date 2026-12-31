import { drizzle } from "drizzle-orm/node-postgres"
import { type PgAsyncWithReplicas, withReplicas } from "drizzle-orm/pg-core"
import { Pool } from "pg"

export type DrizzleClientConfig = {
  url: string
  /**
   * 省略時は replica を使わない（primary のみで read/write 両方を扱う）
   */
  replicaUrl?: string
  /**
   * Pool のアイドル中の接続で起きたエラーを受け取る。省略すると console.error に出す
   */
  onError?: (error: Error) => void
}

/**
 * Postgres への接続の Pool を作り、アイドル中の接続のエラーを onError に渡すリスナを登録する。接続ごとにセッションのタイムゾーンを UTC に固定する
 */
const createPool = (connectionString: string, onError: (error: Error) => void): Pool => {
  // 日時の列は timestamp（タイムゾーン無し）で、Drizzle は UTC として読み書きするが、default の now() はセッションのタイムゾーンで評価される。
  // UTC に固定しないと、Postgres が UTC 以外（ローカルの docker compose は Asia/Tokyo）のとき created_at がずれる
  const pool = new Pool({ connectionString, options: "-c TimeZone=UTC" })
  // pg の Pool は、アイドル中の接続が切れると error を emit し、リスナが無いとプロセスが落ちる
  pool.on("error", onError)
  return pool
}

/**
 * Pool から Drizzle の DB を作る
 */
const createDatabase = (pool: Pool) => drizzle({ client: pool })

/**
 * withReplicas で作った Drizzle の DB client に、primary と replica の Pool を閉じる `$disconnect()` を足したもの
 */
export type DrizzleClient = PgAsyncWithReplicas<ReturnType<typeof createDatabase>> & {
  $disconnect: () => Promise<void>
}

export type DrizzleTransaction = Parameters<Parameters<DrizzleClient["transaction"]>[0]>[0]

/**
 * config の URL に繋ぐ Drizzle の DB client を作る。replicaUrl を渡すと、select・$count・with・query などを replica に（with から始めた書き込みも replica に送る）、insert・update・delete・execute・transaction などを primary に送る（db.$primary から呼ぶとどれも primary に送る）
 */
export const createDrizzleClient = (config: DrizzleClientConfig): DrizzleClient => {
  const onError = config.onError ?? ((error: Error): void => {
    console.error("[db] idle client error:", error.message)
  })
  const primaryPool = createPool(config.url, onError)
  const primary = createDatabase(primaryPool)

  const replicaPool = config.replicaUrl ? createPool(config.replicaUrl, onError) : undefined
  // replica が無いときも primary を replica として渡し、戻り値の型と `$primary` の有無を揃える
  const replica = replicaPool ? createDatabase(replicaPool) : primary

  return Object.assign(withReplicas(primary, [replica]), {
    $disconnect: async (): Promise<void> => {
      await Promise.all([primaryPool.end(), replicaPool?.end()])
    },
  })
}
