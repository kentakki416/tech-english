import { overrideTestConnectionEnv } from "./test-connection"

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
 * web と共有する秘密。レート制限が利用者の IP の header を見ることを、本番と同じ trialRateLimiter で確かめるため
 */
process.env.WEB_CLIENT_IP_SECRET =
  process.env.WEB_CLIENT_IP_SECRET || "test-web-client-ip-secret-at-least-32-chars"

/**
 * test:ci では dotenvx を通さないため DATABASE_URL が未設定。
 * packages/db 側は DEFAULT_URL にフォールバックするが、apiEnvSchema の
 * z.string().url() を満たすためにここでも明示的に補完しておく。
 */
process.env.DATABASE_URL =
  process.env.DATABASE_URL || "postgresql://postgres:password@localhost:5433/tech-english_test"

overrideTestConnectionEnv(process.env)
