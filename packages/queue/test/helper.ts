import { createRedisClient, type Redis } from "@repo/redis"

/**
 * テストの実 Redis（REDIS_URL、無ければ localhost:6380）への接続を、BullMQ の Worker が使える設定（`maxRetriesPerRequest: null`）で作る
 */
export const createTestRedis = (): Redis =>
  /**
   * **実 Redis を使い、モックしない。** キー名・BullMQ の状態遷移・リトライの
   * 挙動は mock では検出できない（`apps/api/CLAUDE.md` のテスト方針）。
   *
   * BullMQ の Worker は `maxRetriesPerRequest: null` の接続が必須（BullMQ 5.x 要件）。
   */
  createRedisClient({
    options: { maxRetriesPerRequest: null },
    url: process.env.REDIS_URL ?? "redis://localhost:6380",
  })

/**
 * テストで使った queue のキー（`bull:{queueName}:*`）だけを削除する
 */
export const cleanupQueueKeys = async (redis: Redis, queueName: string): Promise<void> => {
  /**
   * **FLUSHDB は絶対に使わない。** ローカルの Redis は他プロジェクトと共有されうるため、
   * 過去に別プロジェクトのデータを消す事故を起こしている。必ず prefix で絞る。
   */
  const keys = await redis.keys(`bull:${queueName}:*`)
  if (keys.length > 0) await redis.del(...keys)
}

/**
 * BullMQ の状態遷移のような非同期の変化を待つため、predicate が true を返すまで intervalMs ごとに確かめる。
 * timeoutMs 以内に満たされなければ throw する
 */
export const waitUntil = async (
  predicate: () => boolean | Promise<boolean>,
  { intervalMs = 25, timeoutMs = 5000 } = {},
): Promise<void> => {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await predicate()) return
    await new Promise((resolve) => setTimeout(resolve, intervalMs))
  }
  throw new Error(`waitUntil: ${timeoutMs}ms 以内に条件が満たされなかった`)
}
