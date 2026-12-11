import Redis, { type RedisOptions } from "ioredis"

export type CreateRedisClientOptions = {
  /**
   * 省略時は process.env.REDIS_URL、それも無ければ localhost にフォールバック
   */
  url?: string
  options?: RedisOptions
  /**
   * ioredis は再接続失敗時に `error` を emit し、**リスナが無いと常駐プロセスが落ちる**。
   * 省略時は console.error にフォールバックするが、各 app の logger を渡すのが望ましい。
   */
  onError?: (error: Error) => void
}

const DEFAULT_URL = "redis://localhost:6380"

/**
 * 接続先の Redis の URL を、環境変数 REDIS_URL から決める。無ければ DEFAULT_URL
 */
const resolveUrlFromEnv = (): string => process.env.REDIS_URL ?? DEFAULT_URL

/**
 * Redis への新しい接続を作り、接続のエラーを onError（省略時は console.error）に渡すリスナを登録する。
 * 呼ぶたびに別の接続を作る（BullMQ や Pub/Sub の subscriber は別接続が必須）
 */
export const createRedisClient = (params: CreateRedisClientOptions = {}): Redis => {
  const client = instantiateRedisClient(params)
  const onError = params.onError ?? ((error: Error): void => {
    console.error("[redis] connection error:", error.message)
  })
  client.on("error", onError)
  return client
}

/**
 * params の URL（省略時は環境変数か DEFAULT_URL）と options で ioredis の接続を作る
 */
const instantiateRedisClient = (params: CreateRedisClientOptions): Redis => {
  const url = params.url ?? resolveUrlFromEnv()
  return new Redis(url, params.options ?? {})
}
