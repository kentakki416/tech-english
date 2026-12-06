const DEFAULT_TEST_DB_NAME = "tech-english_test"

const DEFAULT_TEST_REDIS_DB = 1

const DEFAULT_REDIS_URL = "redis://localhost:6380"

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

const INVALID_REDIS_URL_MESSAGE = "REDIS_URL must be a redis:// or rediss:// URL so that tests can switch to the test DB number"

type TestConnection = {
  dbName: string
  redisDb: number
  redisUrl: string
}

/**
 * dev の DB の写し（`tech-english_dev_<名前>`）は、名前を `test` にすると `_test` で終わるので、`_dev` を含む名前もテスト用とみなさない
 */
export const isTestDatabaseName = (name: string): boolean => name.endsWith("_test") && !name.includes("_dev")

const resolveTestDbName = (testDbName: string | undefined): string => {
  if (!testDbName) return DEFAULT_TEST_DB_NAME
  if (!TEST_DB_NAME_PATTERN.test(testDbName) || !isTestDatabaseName(testDbName)) {
    throw new Error(
      `TEST_DB_NAME must be at most 63 letters, digits, "_" or "-", end with "_test" and not contain "_dev" (got "${testDbName}")`,
    )
  }
  return testDbName
}

const resolveTestRedisDb = (testRedisDb: string | undefined): number => {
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

export const parseConnectionUrl = (connectionUrl: string, envName: string): URL => {
  try {
    return new URL(connectionUrl)
  } catch {
    /**
     * new URL の TypeError は input に値（password を含みうる）をそのまま持ち、vitest はそれもログに出すので、値も cause も付けずに、
     * どの env が悪いかだけを出して投げ直す
     */
    throw new Error(`${envName} is not a valid URL (percent-encode characters such as "#" in the password)`)
  }
}

/**
 * read replica の接続先として、同じサーバーの存在しない DB を指す（replica を通った読み取りは必ず失敗する）
 */
export const buildMissingReplicaUrl = (): string => {
  const url = parseConnectionUrl(process.env.DATABASE_URL ?? "postgresql://postgres:password@localhost:5433/tech-english_test", "DATABASE_URL")
  url.pathname = "/tech-english_missing_replica"
  return url.toString()
}

const buildTestRedisUrl = (redisUrl: string | undefined, redisDb: number): string => {
  const testRedisUrl = parseConnectionUrl(redisUrl || DEFAULT_REDIS_URL, "REDIS_URL")
  testRedisUrl.pathname = `/${redisDb}`
  /**
   * スキームの無い値（localhost:6380 など）は、new URL が localhost: をスキームとして読んで pathname の代入を無視し、
   * ioredis はその値に redis:// を補って DB 0 に繋ぐ。値の形によらず開発用の DB 0 を FLUSHDB しないよう、置き換わったかを確かめる
   */
  if (!["redis:", "rediss:"].includes(testRedisUrl.protocol) || testRedisUrl.pathname !== `/${redisDb}`) {
    throw new Error(INVALID_REDIS_URL_MESSAGE)
  }
  return testRedisUrl.toString()
}

export const resolveTestConnection = (env: NodeJS.ProcessEnv): TestConnection => {
  const dbName = resolveTestDbName(env.TEST_DB_NAME)
  const redisDb = resolveTestRedisDb(env.TEST_REDIS_DB)
  /**
   * DB だけ分けて Redis の番号を既定の 1 のまま（未設定か 1）にすると、既定で流す worktree と Redis の DB 1 を共有し、
   * 互いの FLUSHDB で Redis を使うテストが落ちる
   */
  if (dbName !== DEFAULT_TEST_DB_NAME && redisDb === DEFAULT_TEST_REDIS_DB) {
    throw new Error(
      `TEST_REDIS_DB must be set to a number other than ${DEFAULT_TEST_REDIS_DB} when TEST_DB_NAME is set to a non-default name (got TEST_DB_NAME "${dbName}", TEST_REDIS_DB "${env.TEST_REDIS_DB ?? ""}")`,
    )
  }
  return { dbName, redisDb, redisUrl: buildTestRedisUrl(env.REDIS_URL, redisDb) }
}

/**
 * env の DB_NAME と REDIS_URL を、設定されていてもテスト用の接続先に書き換える
 */
export const overrideTestConnectionEnv = (env: NodeJS.ProcessEnv): void => {
  const { dbName, redisUrl } = resolveTestConnection(env)

  /**
   * test/controller/setup.ts が全テーブルを TRUNCATE する。.env.local の DB_NAME は開発用の tech-english_dev なので、
   * 未設定のときだけ補う形だと、`pnpm test` を通さずに .env.local を読ませて vitest を流したときに開発用の DB を空にしてしまう
   */
  env.DB_NAME = dbName

  /**
   * test/controller/setup.ts が flushdb する。`pnpm test` は dotenvx で .env.local の REDIS_URL（DB の番号なし＝開発用の DB 0）を入れるので、
   * 未設定のときだけ補う形だと、テストのたびに開発用の Redis（refresh token など）を空にしてしまう
   */
  env.REDIS_URL = redisUrl
}

export const forTesting = { resolveTestDbName, resolveTestRedisDb }
