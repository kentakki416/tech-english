const DEFAULT_TEST_DB_NAME = "tech-english_test"

const DEFAULT_TEST_REDIS_DB = 1

/**
 * `_test` で終わるだけでなく、使える文字も絞る。DB 名は DATABASE_URL の DB 名の部分に差し込まれる
 * （packages/db の buildConnectionString）ので、`?` や `/` を含む名前は、`_test` で終わっていても別の DB に繋がりうる
 */
const TEST_DB_NAME_PATTERN = /^[A-Za-z0-9_-]+_test$/

/**
 * Redis の既定の設定（databases 16）で使える最後の番号
 */
const MAX_TEST_REDIS_DB = 15

export const resolveTestDbName = (testDbName: string | undefined): string => {
  if (!testDbName) return DEFAULT_TEST_DB_NAME
  if (!TEST_DB_NAME_PATTERN.test(testDbName)) {
    throw new Error(`TEST_DB_NAME must consist of letters, digits, "_" or "-" and end with "_test" (got "${testDbName}")`)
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
