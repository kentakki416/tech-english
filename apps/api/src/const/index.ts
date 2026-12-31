/**
 * production 以外でだけ、access token を求めないパス。/media（cron が .storage/audio/ に書いた読み上げの mp3 の配信）は、
 * <audio> が Authorization ヘッダを付けられないので含める
 */
const DEV_ONLY_PUBLIC_PATHS = process.env.NODE_ENV !== "production"
  ? ["/api/auth/dev-login", "/media"]
  : []

/**
 * Stripe の webhook の受け口（Stripe が呼ぶので認証の対象外）
 */
export const STRIPE_WEBHOOK_PATH = "/api/billing/webhook"

/**
 * 決済の処理でユーザーの行のロックを待つ上限（ミリ秒）。接続とロックを持ったまま待ち続けると、
 * 同じユーザーの処理が重なったときに pool の接続が尽き、ほかの API まで止まるので、長く待たずに失敗させる
 */
export const BILLING_USER_LOCK_TIMEOUT_MS = 5_000

export const PUBLIC_PATHS: readonly string[] = [
  "/api/auth/github",
  "/api/auth/google",
  "/api/auth/refresh",
  STRIPE_WEBHOOK_PATH,
  "/api/grammar",
  "/api/health",
  "/api/trial",
  ...DEV_ONLY_PUBLIC_PATHS,
]

export const ADMIN_PATH_PREFIX = "/api/admin"

const ADMIN_DEV_ONLY_PUBLIC_PATHS = process.env.NODE_ENV !== "production"
  ? ["/auth/dev-login"]
  : []

/**
 * admin の API のうち、admin の access token を求めないパス（ADMIN_PATH_PREFIX からの相対）
 */
export const ADMIN_PUBLIC_PATHS: readonly string[] = [
  "/auth/google",
  // logout は refresh token で本人を確かめるので、access token が切れていても呼べるように含める
  "/auth/logout",
  "/auth/refresh",
  ...ADMIN_DEV_ONLY_PUBLIC_PATHS,
]

export const LOG_EXCLUDE_PATHS = [
  "/api/health",
  "/api/health/ready",
] as const

/**
 * 収集中（queued / running）のまま、この分数を過ぎた収集の記録は終わらなかったとみなして failed にする。
 * worker が止まって記録が収集中のまま残ると、そのソースを二度と収集できなくなるため。
 * 1 回の上限（100 文書）を GitHub API で取って抽出する時間に十分な余裕を持たせた（cron の generate:questions の回収と同じ長さ）。
 * queued は依頼した時刻（created_at）、running は worker が始めた時刻（started_at）から数える
 */
export const SOURCE_COLLECTION_RUN_TIMEOUT_MINUTES = 30
