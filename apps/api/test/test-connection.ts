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

type TestConnectionEnvName = "DATABASE_URL" | "REDIS_URL"

/**
 * テスト用の接続先に置き換える env ごとの、受け付けるスキームと、置き換えられないときのエラーの文言
 */
const TEST_CONNECTION_URL_RULES: Record<TestConnectionEnvName, { invalidMessage: string, protocols: string[] }> = {
  DATABASE_URL: {
    invalidMessage: "DATABASE_URL must be a postgres:// or postgresql:// URL so that tests can switch to the test DB name",
    protocols: ["postgres:", "postgresql:"],
  },
  REDIS_URL: {
    invalidMessage: "REDIS_URL must be a redis:// or rediss:// URL so that tests can switch to the test DB number",
    protocols: ["redis:", "rediss:"],
  },
}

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

/**
 * env の TEST_DB_NAME からテスト用の DB 名を決める。未設定なら tech-english_test を返し、テスト用の名前にできない値なら throw する
 */
const resolveTestDbName = (testDbName: string | undefined): string => {
  if (!testDbName) return DEFAULT_TEST_DB_NAME
  if (!TEST_DB_NAME_PATTERN.test(testDbName) || !isTestDatabaseName(testDbName)) {
    throw new Error(
      `TEST_DB_NAME must be at most 63 letters, digits, "_" or "-", end with "_test" and not contain "_dev" (got "${testDbName}")`,
    )
  }
  return testDbName
}

/**
 * env の TEST_REDIS_DB からテスト用の Redis の DB の番号を決める。未設定なら 1 を返し、1〜15 の整数でなければ throw する
 */
const resolveTestRedisDb = (testRedisDb: string | undefined): number => {
  if (!testRedisDb) return DEFAULT_TEST_REDIS_DB
  const db = Number(testRedisDb)
  // 0 は開発用（.env.local の REDIS_URL）なので受け付けない
  if (!/^\d+$/.test(testRedisDb) || db < 1 || db > MAX_TEST_REDIS_DB) {
    throw new Error(`TEST_REDIS_DB must be an integer from 1 to ${MAX_TEST_REDIS_DB} (got "${testRedisDb}")`)
  }
  return db
}

/**
 * envName の接続先の URL を読む。URL として読めなければ、値を含めずに envName だけを出して throw する
 */
export const parseConnectionUrl = (connectionUrl: string, envName: string): URL => {
  try {
    return new URL(connectionUrl)
  } catch {
    // new URL の TypeError は input に値（password を含みうる）をそのまま持ち、vitest はそれもログに出すので、値も cause も付けずに、
    // どの env が悪いかだけを出して投げ直す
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
 * envName の接続先の URL の path を pathname（DB 名か Redis の DB の番号）に置き換えた URL を返す。
 * スキームが envName のものでないか、path が置き換わらない値なら、値を含めずに throw する
 */
const replaceConnectionUrlPathname = (envName: TestConnectionEnvName, connectionUrl: string, pathname: string): string => {
  const { invalidMessage, protocols } = TEST_CONNECTION_URL_RULES[envName]
  const url = parseConnectionUrl(connectionUrl, envName)
  url.pathname = pathname
  // スキームの後に // の無い値（postgresql:tech-english_dev や、localhost: をスキームとして読むスキームの無い localhost:6380）は、
  // new URL が pathname の代入を無視する（ioredis は localhost:6380 に redis:// を補って DB 0 に繋ぐ）。
  // 値の形によらず開発用の DB を TRUNCATE・FLUSHDB しないよう、スキームと、path が置き換わったかを確かめる
  if (!protocols.includes(url.protocol) || url.pathname !== pathname) {
    throw new Error(invalidMessage)
  }
  return url.toString()
}

/**
 * env の TEST_DB_NAME・TEST_REDIS_DB から決めたテスト用の DB 名と Redis の DB の番号と、DATABASE_URL・REDIS_URL
 * （無ければローカルの docker compose の値）をそれに置き換えた接続先の URL を返す。テスト用にできない値なら throw する
 */
export const resolveTestConnection = (env: NodeJS.ProcessEnv): TestConnection => {
  const dbName = resolveTestDbName(env.TEST_DB_NAME)
  const redisDb = resolveTestRedisDb(env.TEST_REDIS_DB)
  // DB だけ分けて Redis の番号を既定の 1 のまま（未設定か 1）にすると、既定で流す worktree と Redis の DB 1 を共有し、
  // 互いの FLUSHDB で Redis を使うテストが落ちる
  if (dbName !== DEFAULT_TEST_DB_NAME && redisDb === DEFAULT_TEST_REDIS_DB) {
    throw new Error(
      `TEST_REDIS_DB must be set to a number other than ${DEFAULT_TEST_REDIS_DB} when TEST_DB_NAME is set to a non-default name (got TEST_DB_NAME "${dbName}", TEST_REDIS_DB "${env.TEST_REDIS_DB ?? ""}")`,
    )
  }
  return {
    databaseUrl: replaceConnectionUrlPathname("DATABASE_URL", env.DATABASE_URL || DEFAULT_DATABASE_URL, `/${dbName}`),
    dbName,
    redisDb,
    redisUrl: replaceConnectionUrlPathname("REDIS_URL", env.REDIS_URL || DEFAULT_REDIS_URL, `/${redisDb}`),
  }
}

/**
 * env の DATABASE_URL の DB 名と REDIS_URL の DB の番号を、設定されていてもテスト用の接続先に書き換える
 */
export const overrideTestConnectionEnv = (env: NodeJS.ProcessEnv): void => {
  const { databaseUrl, redisUrl } = resolveTestConnection(env)

  // `pnpm test` は dotenvx で .env.local の開発用の DATABASE_URL（tech-english_dev）を入れるので、設定されていても置き換える。
  // 置き換えないと、テストのたびに test/controller/setup.ts の TRUNCATE が開発用の DB を空にする
  env.DATABASE_URL = databaseUrl

  // `pnpm test` は dotenvx で .env.local の開発用の REDIS_URL（DB の番号なしで DB 0）を入れるので、設定されていても置き換える。
  // 置き換えないと、テストのたびに test/controller/setup.ts の FLUSHDB が開発用の Redis（refresh token など）を空にする
  env.REDIS_URL = redisUrl
}

export const forTesting = { resolveTestDbName, resolveTestRedisDb }
