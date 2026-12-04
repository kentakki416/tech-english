const DEFAULT_TEST_DB_NAME = "tech-english_test"

const DEFAULT_TEST_REDIS_DB = 1

/**
 * `_test` で終わるだけでなく、使える文字と長さも絞る。DB 名は DATABASE_URL の DB 名の部分に差し込まれる
 * （packages/db の buildConnectionString）ので、`?` や `/` を含む名前は、`_test` で終わっていても別の DB に繋がりうる。
 * Postgres は 63 バイトを超える DB 名を切り詰めるので、それより長い名前は末尾の `_test` が落ちた DB に繋がる
 */
const TEST_DB_NAME_PATTERN = /^[A-Za-z0-9_-]{1,58}_test$/

/**
 * Redis の既定の設定（databases 16）で使える最後の番号
 */
const MAX_TEST_REDIS_DB = 15

export const resolveTestDbName = (testDbName: string | undefined): string => {
  if (!testDbName) return DEFAULT_TEST_DB_NAME
  if (!TEST_DB_NAME_PATTERN.test(testDbName)) {
    throw new Error(`TEST_DB_NAME must be at most 63 letters, digits, "_" or "-" and end with "_test" (got "${testDbName}")`)
  }
  return testDbName
}

export const resolveTestRedisDb = (testRedisDb: string | undefined): number => {
  if (!testRedisDb) return DEFAULT_TEST_REDIS_DB
  const db = Number(testRedisDb)
  /**
   * 0 は開発用（.env.local の REDIS_URL）なので受け付けない
   */
  if (!/^\d+$/.test(testRedisDb) || db < 1 || db > MAX_TEST_REDIS_DB) {
    throw new Error(`TEST_REDIS_DB must be an integer from 1 to ${MAX_TEST_REDIS_DB} (got "${testRedisDb}")`)
  }
  return db
}

/**
 * env の DB_NAME と REDIS_URL の DB の番号を、設定されていてもテスト用の接続先に書き換える
 */
export const overrideTestConnectionEnv = (env: NodeJS.ProcessEnv): void => {
  /**
   * test/controller/setup.ts が全テーブルを TRUNCATE する。.env.local の DB_NAME は開発用の tech-english_dev なので、
   * 未設定のときだけ補う形だと、`pnpm test` を通さずに .env.local を読ませて vitest を流したときに開発用の DB を空にしてしまう
   */
  env.DB_NAME = resolveTestDbName(env.TEST_DB_NAME)

  /**
   * test/controller/setup.ts が flushdb する。`pnpm test` は dotenvx で .env.local の REDIS_URL（DB の番号なし＝開発用の DB 0）を入れるので、
   * 未設定のときだけ補う形だと、テストのたびに開発用の Redis（refresh token など）を空にしてしまう
   */
  const testRedisUrl = new URL(env.REDIS_URL || "redis://localhost:6380")
  testRedisUrl.pathname = `/${resolveTestRedisDb(env.TEST_REDIS_DB)}`
  env.REDIS_URL = testRedisUrl.toString()
}
