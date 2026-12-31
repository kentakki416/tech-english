import Redis, { type RedisOptions } from "ioredis"

export type RedisClientConfig = {
  url: string
  options?: RedisOptions
  /**
   * client が emit する `error`（接続のエラーなど）を受け取る関数。省略すると console.error に出す
   */
  onError?: (error: Error) => void
}

/**
 * config の URL と options で、呼ぶたびに Redis への新しい接続を作り、`error` を onError に渡すリスナを登録する
 */
export const createRedisClient = (config: RedisClientConfig): Redis => {
  const client = new Redis(config.url, config.options ?? {})
  // リスナが無いと、ioredis が直接 emit する一部のエラーで例外が投げられてプロセスが落ちるので、省略時もリスナを張る
  const onError = config.onError ?? ((error: Error): void => {
    console.error("[redis] connection error:", error.message)
  })
  client.on("error", onError)
  return client
}
