import { createDrizzleClient, sql } from "@repo/db"
import { createRedisClient } from "@repo/redis"

import { env } from "../../src/env"
import { isTestDatabaseName } from "../test-connection"

const db = createDrizzleClient({ url: env.DATABASE_URL })
const redis = createRedisClient({ url: env.REDIS_URL })

export { db as testDb }
export { redis as testRedis }

/**
 * テストファイルごとに一度だけ取得し、以降はキャッシュを使い回す（vitest はテストファイルごとにモジュールを読み直す）
 */
let cachedTableNames: string[] | null = null

/**
 * テスト用の DB の `public` スキーマのテーブル名を返す。1 回読んだらファイルの中にとっておき、次からはそれを返す
 */
const fetchTableNames = async (): Promise<string[]> => {
  if (cachedTableNames) return cachedTableNames
  /**
   * Drizzle の管理テーブルは drizzle スキーマにあるので、public スキーマだけを見れば対象から外れる
   */
  const result = await db.execute<{ tablename: string }>(sql`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
  `)
  cachedTableNames = result.rows.map((row) => row.tablename)
  return cachedTableNames
}

class NotTestDatabaseError extends Error {}

/**
 * 実際に繋いでいる DB の名前が、テスト用の DB の名前（`_test` で終わり `_dev` を含まない）かを確かめ、違えば NotTestDatabaseError を throw する
 */
const assertConnectedToTestDatabase = async (): Promise<void> => {
  /**
   * DATABASE_URL は test/vitest.setup.ts でテスト用の DB に置き換えているが、置き換えを通らずに読み込まれても
   * 開発用の DB を空にしないよう、TRUNCATE の前に実際の接続先で確かめる
   */
  const result = await db.execute<{ name: string }>(sql`SELECT current_database() AS name`)
  const name = result.rows[0]?.name
  if (!name || !isTestDatabaseName(name)) {
    throw new NotTestDatabaseError(
      `Refusing to truncate tables: connected database "${name}" is not a test database (name must end with "_test" and not contain "_dev")`,
    )
  }
}

/**
 * 接続先はテストファイルごとに一度だけ確かめる
 */
let isTestDatabaseVerified = false

/**
 * テスト用の DB の `public` スキーマのテーブルをすべて TRUNCATE する。テストファイルごとの最初の 1 回だけ、接続先がテスト用の DB かを確かめ、違えば throw する
 */
export const cleanupTestData = async (): Promise<void> => {
  if (!isTestDatabaseVerified) {
    await assertConnectedToTestDatabase()
    isTestDatabaseVerified = true
  }
  const names = await fetchTableNames()
  if (names.length === 0) return
  const tables = names.map((name) => `"${name}"`).join(", ")
  await db.execute(sql.raw(`TRUNCATE TABLE ${tables} CASCADE`))
}

/**
 * テスト用の Redis の、接続中の DB 番号のキーをすべて消す
 */
export const cleanupTestRedis = async (): Promise<void> => {
  /**
   * FLUSHDB は接続中の DB 番号だけを消すので、開発用のデータには影響しない
   */
  await redis.flushdb()
}

/**
 * テスト用の DB の接続を閉じる
 */
export const disconnectTestDb = async (): Promise<void> => {
  await db.$disconnect()
}

/**
 * テスト用の Redis の接続を閉じる
 */
export const disconnectTestRedis = async (): Promise<void> => {
  await redis.quit()
}

export const forTesting = { NotTestDatabaseError }
