import Redis, { type RedisOptions } from "ioredis"

export type RedisClientConfig = {
  url: string
  options?: RedisOptions
  /**
   * ioredis は再接続失敗時に `error` を emit し、**リスナが無いと常駐プロセスが落ちる**。
   * 省略時は console.error にフォールバックするが、各 app の logger を渡すのが望ましい。
   */
  onError?: (error: Error) => void
}

/**
 * config の URL と options で Redis への新しい接続を作り、接続のエラーを onError（省略時は console.error）に渡すリスナを登録する。
 * 呼ぶたびに別の接続を作る（BullMQ や Pub/Sub の subscriber は別接続が必須）
 */
export const createRedisClient = (config: RedisClientConfig): Redis => {
  const client = new Redis(config.url, config.options ?? {})
  const onError = config.onError ?? ((error: Error): void => {
    console.error("[redis] connection error:", error.message)
  })
  client.on("error", onError)
  return client
}
