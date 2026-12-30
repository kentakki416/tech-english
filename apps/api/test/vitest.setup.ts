import { overrideTestConnectionEnv } from "./test-connection"

// setupFiles はテストのファイルより先に動くので、ここで入れた env を src/env.ts などが読む
process.env.LOGGER_TYPE = process.env.LOGGER_TYPE || "silent"

// src/env.ts が JWT の鍵に 32 文字以上を求めるので、テスト用の既定値も 32 文字以上にする
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "test-jwt-access-secret-at-least-32-chars"
process.env.JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "test-jwt-refresh-secret-at-least-32-chars"
// admin の鍵は一般ユーザーの鍵と別の値にする（同じ値だと src/env.ts の検証で起動が止まる）
process.env.JWT_ADMIN_ACCESS_SECRET =
  process.env.JWT_ADMIN_ACCESS_SECRET || "test-jwt-admin-access-secret-at-least-32-chars"
process.env.JWT_ADMIN_REFRESH_SECRET =
  process.env.JWT_ADMIN_REFRESH_SECRET || "test-jwt-admin-refresh-secret-at-least-32-chars"
process.env.JWT_ACCESS_EXPIRATION = process.env.JWT_ACCESS_EXPIRATION || "15m"
process.env.JWT_REFRESH_EXPIRATION = process.env.JWT_REFRESH_EXPIRATION || "7d"

// レート制限が利用者の IP の header を見ることを、本番と同じ trialRateLimiter で確かめるため、web と共有する秘密を入れる
process.env.WEB_CLIENT_IP_SECRET =
  process.env.WEB_CLIENT_IP_SECRET || "test-web-client-ip-secret-at-least-32-chars"

overrideTestConnectionEnv(process.env)
