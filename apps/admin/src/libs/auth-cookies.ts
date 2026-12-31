/**
 * web（app_*）と同じホストで動くと、ポートが違っても cookie を共有するため名前を分ける
 */
export const ACCESS_TOKEN_COOKIE = "admin_access_token"
export const OAUTH_REDIRECT_COOKIE = "admin_oauth_redirect"
export const OAUTH_STATE_COOKIE = "admin_oauth_state"
export const REFRESH_TOKEN_COOKIE = "admin_refresh_token"

const isProduction = process.env.NODE_ENV === "production"

const ACCESS_TOKEN_MAX_AGE = 60 * 15
const OAUTH_COOKIE_MAX_AGE = 60 * 5
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7

/**
 * access token と refresh token の cookie の sameSite は lax にする。Google から callback を経て画面へ移る遷移は外のサイトから始まるので、
 * strict だと最後の画面で cookie が送られない（サインインの CSRF は state で防ぐ）
 */
export const ACCESS_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  maxAge: ACCESS_TOKEN_MAX_AGE,
  path: "/",
  sameSite: "lax",
  secure: isProduction,
} as const

export const REFRESH_TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  maxAge: REFRESH_TOKEN_MAX_AGE,
  path: "/",
  sameSite: "lax",
  secure: isProduction,
} as const

export const OAUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  maxAge: OAUTH_COOKIE_MAX_AGE,
  path: "/",
  sameSite: "lax",
  secure: isProduction,
} as const

/**
 * access token の期限がこの秒数を切っていたら「期限が近い」とみなす。
 * proxy が先に更新しておき、api に届くまでの間に期限が切れて 401 になるのを避けるため
 */
const ACCESS_TOKEN_REFRESH_MARGIN_SECONDS = 30

/**
 * access token を refresh するかを決める。exp まで ACCESS_TOKEN_REFRESH_MARGIN_SECONDS 秒を切っているか、exp を読めないときに true を返す。署名は検証しない
 */
export const shouldRefreshAccessToken = (token: string): boolean => {
  // 署名の検証は api がするので、ここでは payload の exp を読むだけにする
  try {
    const payload = token.split(".")[1] ?? ""
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
    const { exp } = JSON.parse(json) as { exp?: unknown }
    if (typeof exp !== "number") return true
    return exp - ACCESS_TOKEN_REFRESH_MARGIN_SECONDS <= Date.now() / 1000
  } catch {
    return true
  }
}
