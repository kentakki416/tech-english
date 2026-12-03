import { resolveTestDbName, resolveTestRedisDb } from "./test-connection"

/**
 * setupFiles はテストモジュールの import より前に実行されるので、環境変数を参照する src/ 配下のモジュール
 * （env.ts など）が読み込まれる前に値を設定できる
 */
process.env.LOGGER_TYPE = process.env.LOGGER_TYPE || "silent"

/**
 * JWT secret は src/env.ts の apiEnvSchema で min(32) 制約があるため、
 * テスト用デフォルトも 32 文字以上にする
 */
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "test-jwt-access-secret-at-least-32-chars"
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "test-jwt-refresh-secret-at-least-32-chars"
/**
 * admin の鍵は一般ユーザーの鍵と別の値にする（同じ値だと env.ts の検証で起動が止まる）
 */
process.env.JWT_ADMIN_ACCESS_SECRET =
  process.env.JWT_ADMIN_ACCESS_SECRET || "test-jwt-admin-access-secret-at-least-32-chars"
process.env.JWT_ADMIN_REFRESH_SECRET =
  process.env.JWT_ADMIN_REFRESH_SECRET || "test-jwt-admin-refresh-secret-at-least-32-chars"
process.env.JWT_ACCESS_EXPIRATION = process.env.JWT_ACCESS_EXPIRATION || "15m"
process.env.JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION || "7d"

/**
 * test:ci では dotenvx を通さないため DATABASE_URL が未設定。
 * packages/db 側は DEFAULT_URL にフォールバックするが、apiEnvSchema の
 * z.string().url() を満たすためにここでも明示的に補完しておく。
 */
process.env.DATABASE_URL =
  process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5433/tech-english_test"

/**
 * DB 名は設定されていても TEST_DB_NAME から決めたテスト用の名前に置き換える（test/controller/setup.ts が全テーブルを TRUNCATE する）。
 * .env.local の DB_NAME は開発用の tech-english_dev なので、未設定のときだけ補う形だと、
 * `pnpm test` を通さずに .env.local を読ませて vitest を流したときに開発用の DB を空にしてしまう
 */
process.env.DB_NAME = resolveTestDbName(process.env.TEST_DB_NAME)

/**
 * Redis は設定されていても DB の番号を TEST_REDIS_DB から決めたテスト用の番号に置き換える（test/controller/setup.ts が flushdb する）。
 * `pnpm test` は dotenvx で .env.local の REDIS_URL（DB の番号なし＝開発用の DB 0）を入れるので、
 * 未設定のときだけ補う形だと、テストのたびに開発用の Redis（refresh token など）を空にしてしまう
 */
const testRedisUrl = new URL(process.env.REDIS_URL || "redis://localhost:6380")
testRedisUrl.pathname = `/${resolveTestRedisDb(process.env.TEST_REDIS_DB)}`
process.env.REDIS_URL = testRedisUrl.toString()
