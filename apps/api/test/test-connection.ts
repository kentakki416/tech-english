const DEFAULT_TEST_DB_NAME = "tech-english_test"

const DEFAULT_TEST_REDIS_DB = 1

/**
 * DATABASE_URL が無いときに使う、ローカルの docker compose の DB（DB 名はテスト用の名前に置き換える）
 */
const DEFAULT_DATABASE_URL = "postgresql://postgres:password@localhost:5433/tech-english_dev"

const DEFAULT_REDIS_URL = "redis://localhost:6380"

/**
 * `_test` で終わるだけでなく、使える文字と長さも絞る。DB 名は DATABASE_URL の DB 名の部分に差し込まれ、
 * migration（scripts/run-test.sh）には db のコマンドの DB_NAME として渡るので、`?` や `/` を含む名前は、`_test` で終わっていても別の DB に繋がりうる。
 * Postgres は 63 バイトを超える DB 名を切り詰めるので、それより長い名前は末尾の `_test` が落ちた DB に繋がる
 */
const TEST_DB_NAME_PATTERN = /^[A-Za-z0-9_-]{1,58}_test$/

/**
 * Redis の既定の設定（databases 16）で使える最後の番号
 */
const MAX_TEST_REDIS_DB = 15

const INVALID_DATABASE_URL_MESSAGE = "DATABASE_URL must be a postgres:// or postgresql:// URL so that tests can switch to the test DB name"

const INVALID_REDIS_URL_MESSAGE = "REDIS_URL must be a redis:// or rediss:// URL so that tests can switch to the test DB number"

type TestConnection = {
  databaseUrl: string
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
 * read replica の接続先として、databaseUrl と同じサーバーの存在しない DB を指す URL を返す（replica を通った読み取りは必ず失敗する）
 */
export const buildMissingReplicaUrl = (databaseUrl: string): string => {
  const url = parseConnectionUrl(databaseUrl, "DATABASE_URL")
  url.pathname = "/tech-english_missing_replica"
  return url.toString()
}

/**
 * DATABASE_URL（無ければローカルの docker compose の DB）の DB 名を dbName に置き換えた URL を返す。置き換えられない値なら、値を含めずに throw する
 */
const buildTestDatabaseUrl = (databaseUrl: string | undefined, dbName: string): string => {
  const testDatabaseUrl = parseConnectionUrl(databaseUrl || DEFAULT_DATABASE_URL, "DATABASE_URL")
  testDatabaseUrl.pathname = `/${dbName}`
  /**
   * スキームの後に // の無い値（postgresql:tech-english_dev や、localhost: をスキームとして読むスキームの無い localhost:5433/tech-english_dev）は、
   * new URL が pathname の代入を無視する。値の形によらず開発用の DB を TRUNCATE しないよう、スキームと、DB 名が置き換わったかを確かめる
   */
  if (!["postgres:", "postgresql:"].includes(testDatabaseUrl.protocol) || testDatabaseUrl.pathname !== `/${dbName}`) {
    throw new Error(INVALID_DATABASE_URL_MESSAGE)
  }
  return testDatabaseUrl.toString()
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
  return {
    databaseUrl: buildTestDatabaseUrl(env.DATABASE_URL, dbName),
    dbName,
    redisDb,
    redisUrl: buildTestRedisUrl(env.REDIS_URL, redisDb),
  }
}

/**
 * env の DATABASE_URL の DB 名と REDIS_URL の DB の番号を、設定されていてもテスト用の接続先に書き換える
 */
export const overrideTestConnectionEnv = (env: NodeJS.ProcessEnv): void => {
  const { databaseUrl, redisUrl } = resolveTestConnection(env)

  /**
   * test/controller/setup.ts が全テーブルを TRUNCATE する。`pnpm test` は dotenvx で .env.local の DATABASE_URL（開発用の tech-english_dev）を
   * 入れるので、未設定のときだけ補う形だと、テストのたびに開発用の DB を空にしてしまう
   */
  env.DATABASE_URL = databaseUrl

  /**
   * test/controller/setup.ts が flushdb する。`pnpm test` は dotenvx で .env.local の REDIS_URL（DB の番号なし＝開発用の DB 0）を入れるので、
   * 未設定のときだけ補う形だと、テストのたびに開発用の Redis（refresh token など）を空にしてしまう
   */
  env.REDIS_URL = redisUrl
}

export const forTesting = { resolveTestDbName, resolveTestRedisDb }
